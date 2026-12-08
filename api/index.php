<?php
/*
 * Acuamaro Cotizador — API propia (reemplaza a Supabase).
 * Guarda todo en una base SQLite FUERA de la carpeta pública del sitio,
 * así nadie puede descargarla desde internet.
 *
 * Todas las llamadas son POST con JSON: { "accion": "...", ...datos }
 * La sesión viaja en la cabecera X-Sesion.
 */
declare(strict_types=1);

// Nunca mostrar detalles internos (rutas, consultas) en las respuestas.
ini_set('display_errors', '0');
ini_set('log_errors', '1');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
header('Referrer-Policy: no-referrer');

const SESION_DIAS = 60;
const MAX_INTENTOS = 8;          // intentos fallidos de entrada…
const VENTANA_INTENTOS = 900;    // …en 15 minutos
const MAX_INTENTOS_IP = 30;      // fallos desde una misma conexión, probando muchos correos
const ESTADOS = ['Pendiente', 'Aprobada', 'Rechazada'];
const BLOQUEO_SEG = 180;          // una cotización abierta queda reservada 3 min; la app la renueva cada minuto

class Fallo extends Exception {
  public int $http;
  function __construct(string $msg, int $http = 400) { parent::__construct($msg); $this->http = $http; }
}

function responder($data, int $http = 200): void {
  http_response_code($http);
  echo json_encode($http < 400 ? ['ok' => true, 'data' => $data] : ['ok' => false, 'error' => $data], JSON_UNESCAPED_UNICODE);
  exit;
}

/* ---------- carpeta de datos (fuera de public_html) ---------- */
function carpetaDatos(): string {
  // Sube hasta public_html y usa la carpeta del dominio, que no es pública.
  $d = __DIR__;
  while ($d !== dirname($d) && basename($d) !== 'public_html') $d = dirname($d);
  $fuera = basename($d) === 'public_html' ? dirname($d) . '/acuamaro-cotizador-datos' : '';
  if ($fuera !== '' && (is_dir($fuera) || @mkdir($fuera, 0700, true))) return $fuera;
  // Respaldo: carpeta protegida dentro de la app.
  $dentro = __DIR__ . '/datos';
  if (!is_dir($dentro)) @mkdir($dentro, 0700, true);
  if (!is_file("$dentro/.htaccess")) @file_put_contents("$dentro/.htaccess", "Require all denied\nDeny from all\n");
  return $dentro;
}

function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) throw new Fallo('El servidor no tiene SQLite activo.', 500);
  $pdo = new PDO('sqlite:' . carpetaDatos() . '/acuamaro.sqlite', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
  $pdo->exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  $pdo->exec("
    CREATE TABLE IF NOT EXISTS miembros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      nombre TEXT NOT NULL DEFAULT '',
      rol TEXT NOT NULL DEFAULT 'vendedor' CHECK (rol IN ('admin','vendedor')),
      pass TEXT NOT NULL,
      creado TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sesiones (
      token TEXT PRIMARY KEY,
      miembro_id INTEGER NOT NULL REFERENCES miembros(id) ON DELETE CASCADE,
      expira INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data TEXT NOT NULL,
      actualizado TEXT NOT NULL,
      actualizado_por TEXT
    );
    CREATE TABLE IF NOT EXISTS cotizaciones (
      id TEXT PRIMARY KEY,
      numero TEXT NOT NULL,
      cliente TEXT NOT NULL DEFAULT '',
      total REAL NOT NULL DEFAULT 0,
      estado TEXT NOT NULL DEFAULT 'Pendiente',
      data TEXT NOT NULL,
      creado_por TEXT,
      creado TEXT NOT NULL,
      actualizado TEXT NOT NULL,
      actualizado_por TEXT
    );
    CREATE INDEX IF NOT EXISTS cot_creado ON cotizaciones (creado DESC);
    CREATE TABLE IF NOT EXISTS contador (id INTEGER PRIMARY KEY CHECK (id = 1), valor INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS intentos (clave TEXT NOT NULL, ts INTEGER NOT NULL, ip TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS historial (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cot_id TEXT NOT NULL,
      fecha TEXT NOT NULL,
      por TEXT NOT NULL,
      tipo TEXT NOT NULL DEFAULT 'edicion',
      motivo TEXT NOT NULL DEFAULT '',
      cambios TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS hist_cot ON historial (cot_id, id);
    CREATE TABLE IF NOT EXISTS bloqueos (cot_id TEXT PRIMARY KEY, por TEXT NOT NULL, expira INTEGER NOT NULL);
  ");
  // Bases creadas con la primera versión: agrega la columna ip.
  $cols = array_column($pdo->query('PRAGMA table_info(intentos)')->fetchAll(), 'name');
  if (!in_array('ip', $cols, true)) $pdo->exec("ALTER TABLE intentos ADD COLUMN ip TEXT NOT NULL DEFAULT ''");
  return $pdo;
}
function fallo(string $k): void { q('INSERT INTO intentos (clave, ts, ip) VALUES (?,?,?)', [$k, time(), hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '')]); }

function ahora(): string {
  // Con microsegundos: sirve como "versión" de la cotización para no pisar cambios de otra persona.
  $t = microtime(true);
  return gmdate('Y-m-d\TH:i:s', (int)$t) . sprintf('.%06dZ', (int)(($t - floor($t)) * 1e6));
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }

/* ---------- entrada ---------- */
function correo($v): string {
  $m = strtolower(trim((string)$v));
  if (!preg_match('/^[^@\s]+@[^@\s]+\.[^@\s]+$/', $m) || strlen($m) > 200) throw new Fallo('Escribe un correo válido.');
  return $m;
}
function clave($v): string {
  $p = (string)$v;
  if (strlen($p) < 8) throw new Fallo('La contraseña debe tener mínimo 8 caracteres.');
  if (strlen($p) > 200) throw new Fallo('La contraseña es demasiado larga.');
  return $p;
}
function texto($v, int $max = 200): string { return mb_substr(trim((string)$v), 0, $max); }
function jsonDe($v): string {
  if (!is_array($v)) throw new Fallo('Datos inválidos.');
  $j = json_encode($v, JSON_UNESCAPED_UNICODE);
  if ($j === false || strlen($j) > 3_000_000) throw new Fallo('Datos demasiado grandes.');
  return $j;
}

/* ---------- sesiones ---------- */
function crearSesion(int $id): string {
  $t = bin2hex(random_bytes(32));
  q('DELETE FROM sesiones WHERE expira < ?', [time()]);
  q('INSERT INTO sesiones (token, miembro_id, expira) VALUES (?,?,?)', [hash('sha256', $t), $id, time() + SESION_DIAS * 86400]);
  return $t;
}
function tokenActual(): string {
  $t = $_SERVER['HTTP_X_SESION'] ?? '';
  return is_string($t) && preg_match('/^[a-f0-9]{64}$/', $t) ? $t : '';
}
function yo(): array {
  static $yo = null;
  if ($yo) return $yo;
  $t = tokenActual();
  if ($t !== '') {
    $yo = q('SELECT m.id, m.email, m.nombre, m.rol FROM sesiones s JOIN miembros m ON m.id = s.miembro_id
             WHERE s.token = ? AND s.expira > ?', [hash('sha256', $t), time()])->fetch() ?: null;
  }
  if (!$yo) throw new Fallo('Tu sesión terminó. Vuelve a entrar.', 401);
  return $yo;
}
function soloAdmin(): array { $y = yo(); if ($y['rol'] !== 'admin') throw new Fallo('Solo el administrador puede hacer esto.', 403); return $y; }
function publico(array $m): array { return ['email' => $m['email'], 'nombre' => $m['nombre'], 'rol' => $m['rol']]; }

function limitarIntentos(string $mail): string {
  $ip = $_SERVER['REMOTE_ADDR'] ?? '';
  $k = hash('sha256', $mail . '|' . $ip);
  q('DELETE FROM intentos WHERE ts < ?', [time() - VENTANA_INTENTOS]);
  $n = (int)q('SELECT COUNT(*) FROM intentos WHERE clave = ?', [$k])->fetchColumn();
  $nIp = (int)q('SELECT COUNT(*) FROM intentos WHERE ip = ?', [hash('sha256', $ip)])->fetchColumn();
  if ($n >= MAX_INTENTOS || $nIp >= MAX_INTENTOS_IP) throw new Fallo('Demasiados intentos. Espera unos minutos.', 429);
  return $k;
}

function hayAdmin(): bool { return (bool)q("SELECT 1 FROM miembros WHERE rol = 'admin' LIMIT 1")->fetchColumn(); }
// Si el dueño olvida su clave: crear el archivo "restablecer_admin" en la carpeta de datos (Administrador de archivos de Hostinger).
function permisoRestablecer(): string { return carpetaDatos() . '/restablecer_admin'; }

/* ---------- filas ---------- */
function filaCot(array $r): array {
  return [
    'id' => $r['id'], 'numero' => $r['numero'], 'estado' => $r['estado'],
    'data' => json_decode($r['data'], true) ?: new stdClass(),
    'creado' => $r['creado'], 'creado_por' => $r['creado_por'], 'actualizado_por' => $r['actualizado_por'],
    'ediciones' => (int)($r['ediciones'] ?? 0),
    'actualizado' => $r['actualizado'],
    'editando' => $r['editando'] ?? null,
  ];
}
function guardarCot(array $c, string $por, bool $soloSiNueva = false, ?array $hist = null): void {
  $id = texto($c['id'] ?? '', 100);
  if ($id === '') throw new Fallo('Cotización sin identificador.');
  $estado = in_array($c['estado'] ?? '', ESTADOS, true) ? $c['estado'] : 'Pendiente';
  $data = $c['data'] ?? [];
  $fila = [
    'numero' => texto($c['numero'] ?? '', 40) ?: 'COT-' . time(),
    'cliente' => texto($c['cliente'] ?? '', 200),
    'total' => round((float)($c['total'] ?? 0)),
    'estado' => $estado,
    'data' => jsonDe($data),
    'actualizado' => ahora(),
    'actualizado_por' => $por,
  ];
  $existe = q('SELECT 1 FROM cotizaciones WHERE id = ?', [$id])->fetchColumn();
  if ($existe) {
    if ($soloSiNueva) return;
    unset($fila['numero']); // el número de una cotización guardada no se cambia
    q('UPDATE cotizaciones SET cliente=:cliente, total=:total, estado=:estado, data=:data,
       actualizado=:actualizado, actualizado_por=:actualizado_por WHERE id=:id', $fila + ['id' => $id]);
    // Toda modificación de una cotización guardada queda en el seguimiento (no se puede borrar desde la app).
    if ($hist !== null) anotar($id, $por, 'edicion', texto($hist['motivo'] ?? '', 300) ?: 'Sin motivo', texto($hist['cambios'] ?? '', 1500));
  } else {
    $creado = texto($c['creado'] ?? '', 40) ?: ahora();
    q('INSERT INTO cotizaciones (id, numero, cliente, total, estado, data, creado_por, creado, actualizado, actualizado_por)
       VALUES (:id,:numero,:cliente,:total,:estado,:data,:creado_por,:creado,:actualizado,:actualizado_por)',
       $fila + ['id' => $id, 'creado_por' => texto($c['creado_por'] ?? '', 200) ?: $por, 'creado' => $creado]);
  }
}
function bloqueoAjeno(string $id, string $yo): ?string {
  $b = q('SELECT por FROM bloqueos WHERE cot_id = ? AND expira > ?', [$id, time()])->fetchColumn();
  return ($b && $b !== $yo) ? $b : null;
}
function nombreDe(string $mail): string {
  $n = q('SELECT nombre FROM miembros WHERE email = ?', [$mail])->fetchColumn();
  return $n ?: explode('@', $mail)[0];
}
function enEdicion(string $id, string $yo): void {
  if ($otro = bloqueoAjeno($id, $yo)) throw new Fallo(nombreDe($otro) . ' está editando esta cotización. Espera a que termine.', 409);
}
function anotar(string $id, string $por, string $tipo, string $motivo, string $cambios): void {
  q('INSERT INTO historial (cot_id, fecha, por, tipo, motivo, cambios) VALUES (?,?,?,?,?,?)', [$id, ahora(), $por, $tipo, $motivo, $cambios]);
}
function ajustarNumeracion(int $desde): void {
  $actual = (int)(q('SELECT valor FROM contador WHERE id = 1')->fetchColumn() ?: 0);
  if ($desde > $actual) q('INSERT INTO contador (id, valor) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET valor = excluded.valor', [$desde]);
}

/* ---------- acciones ---------- */
function atender(string $accion, array $in) {
  switch ($accion) {

    case 'hay_admin':
      return hayAdmin();

    case 'crear_admin': {
      $mail = correo($in['email'] ?? ''); $pass = clave($in['pass'] ?? ''); $nom = texto($in['nombre'] ?? '');
      $k = limitarIntentos($mail);
      $db = db(); $db->exec('BEGIN IMMEDIATE');
      try {
        $restablecer = is_file(permisoRestablecer());
        $admin = q("SELECT * FROM miembros WHERE rol = 'admin' LIMIT 1")->fetch();
        if ($admin && !$restablecer) throw new Fallo('Ya existe un administrador.', 403);
        if ($admin) {
          // Recuperación del dueño: solo para el mismo correo del administrador.
          if ($admin['email'] !== $mail) { fallo($k); throw new Fallo('Ese no es el correo del administrador.', 403); }
          q('UPDATE miembros SET pass = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $admin['id']]);
          q('DELETE FROM sesiones WHERE miembro_id = ?', [$admin['id']]);
          $id = (int)$admin['id'];
        } else {
          if (q('SELECT 1 FROM miembros WHERE email = ?', [$mail])->fetchColumn()) q('DELETE FROM miembros WHERE email = ?', [$mail]);
          q("INSERT INTO miembros (email, nombre, rol, pass, creado) VALUES (?,?,'admin',?,?)", [$mail, $nom, password_hash($pass, PASSWORD_DEFAULT), ahora()]);
          $id = (int)$db->lastInsertId();
        }
        $db->exec('COMMIT');
      } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
      if ($restablecer) @unlink(permisoRestablecer());
      $m = q('SELECT * FROM miembros WHERE id = ?', [$id])->fetch();
      return ['token' => crearSesion($id), 'yo' => publico($m)];
    }

    case 'entrar': {
      $mail = correo($in['email'] ?? ''); $pass = (string)($in['pass'] ?? '');
      $k = limitarIntentos($mail);
      $m = q('SELECT * FROM miembros WHERE email = ?', [$mail])->fetch();
      // Con correo inexistente también se verifica una clave, para que el tiempo de respuesta no revele qué correos existen.
      $ok = password_verify($pass, $m ? $m['pass'] : '$2y$10$abcdefghijklmnopqrstuuJ8hD8HgOpY0gMy1mOHzL9vXTcN7dW5e');
      if (!$m || !$ok) {
        fallo($k);
        throw new Fallo('Correo o contraseña incorrectos.', 401);
      }
      q('DELETE FROM intentos WHERE clave = ?', [$k]);
      if (password_needs_rehash($m['pass'], PASSWORD_DEFAULT)) q('UPDATE miembros SET pass = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $m['id']]);
      return ['token' => crearSesion((int)$m['id']), 'yo' => publico($m)];
    }

    case 'yo':
      return publico(yo());

    case 'salir':
      if (($t = tokenActual()) !== '') q('DELETE FROM sesiones WHERE token = ?', [hash('sha256', $t)]);
      return true;

    case 'cambiar_pass': {
      $y = yo(); $pass = clave($in['pass'] ?? '');
      q('UPDATE miembros SET pass = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $y['id']]);
      q('DELETE FROM sesiones WHERE miembro_id = ? AND token <> ?', [$y['id'], hash('sha256', tokenActual())]);
      return true;
    }

    case 'cfg_leer': {
      yo();
      $d = q('SELECT data FROM config WHERE id = 1')->fetchColumn();
      return $d ? json_decode($d, true) : null;
    }

    case 'cfg_guardar': {
      $y = soloAdmin();
      q('INSERT INTO config (id, data, actualizado, actualizado_por) VALUES (1,?,?,?)
         ON CONFLICT(id) DO UPDATE SET data = excluded.data, actualizado = excluded.actualizado, actualizado_por = excluded.actualizado_por',
        [jsonDe($in['data'] ?? null), ahora(), $y['email']]);
      return true;
    }

    case 'cot_listar':
      yo();
      return array_map('filaCot', q("SELECT c.*, (SELECT COUNT(*) FROM historial h WHERE h.cot_id = c.id AND h.tipo = 'edicion') AS ediciones,
                                    (SELECT b.por FROM bloqueos b WHERE b.cot_id = c.id AND b.expira > :t) AS editando
                                    FROM cotizaciones c ORDER BY c.creado DESC LIMIT 2000", ['t' => time()])->fetchAll());

    case 'cot_tomar': {
      // Reserva la cotización para editarla. Si otra persona la tiene, avisa quién.
      $y = yo(); $id = texto($in['id'] ?? '', 100);
      $db = db(); $db->exec('BEGIN IMMEDIATE');
      try {
        q('DELETE FROM bloqueos WHERE expira <= ?', [time()]);
        $otro = bloqueoAjeno($id, $y['email']);
        if (!$otro) q('INSERT INTO bloqueos (cot_id, por, expira) VALUES (?,?,?) ON CONFLICT(cot_id) DO UPDATE SET por = excluded.por, expira = excluded.expira', [$id, $y['email'], time() + BLOQUEO_SEG]);
        $act = q('SELECT actualizado FROM cotizaciones WHERE id = ?', [$id])->fetchColumn();
        $db->exec('COMMIT');
      } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
      return $otro ? ['tomada' => false, 'por' => nombreDe($otro), 'actualizado' => $act] : ['tomada' => true, 'actualizado' => $act];
    }

    case 'cot_soltar': {
      $y = yo();
      q('DELETE FROM bloqueos WHERE cot_id = ? AND por = ?', [texto($in['id'] ?? '', 100), $y['email']]);
      return true;
    }

    case 'cot_historial':
      yo();
      return q('SELECT fecha, por, tipo, motivo, cambios FROM historial WHERE cot_id = ? ORDER BY id DESC LIMIT 200', [texto($in['id'] ?? '', 100)])->fetchAll();

    case 'cot_guardar': {
      $y = yo(); $c = $in['cot'] ?? null;
      if (!is_array($c)) throw new Fallo('Datos inválidos.');
      unset($c['creado_por']);
      $id = texto($c['id'] ?? '', 100);
      $db = db(); $db->exec('BEGIN IMMEDIATE');
      try {
        $act = q('SELECT actualizado FROM cotizaciones WHERE id = ?', [$id])->fetchColumn();
        if ($act !== false) {
          enEdicion($id, $y['email']);
          // Si alguien guardó otra versión después de que la abriste, no se pisa su trabajo.
          $base = (string)($in['base'] ?? '');
          if ($base !== '' && $base !== $act) throw new Fallo('Esta cotización cambió mientras la tenías abierta. Ábrela de nuevo desde la bitácora para ver la última versión.', 409);
        }
        guardarCot($c, $y['email'], false, ['motivo' => $in['motivo'] ?? '', 'cambios' => $in['cambios'] ?? '']);
        // Quien guarda queda editándola.
        q('INSERT INTO bloqueos (cot_id, por, expira) VALUES (?,?,?) ON CONFLICT(cot_id) DO UPDATE SET por = excluded.por, expira = excluded.expira', [$id, $y['email'], time() + BLOQUEO_SEG]);
        $nuevo = q('SELECT actualizado FROM cotizaciones WHERE id = ?', [$id])->fetchColumn();
        $db->exec('COMMIT');
      } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
      return ['actualizado' => $nuevo];
    }

    case 'cot_estado': {
      $y = yo(); $id = texto($in['id'] ?? '', 100); $estado = $in['estado'] ?? '';
      if (!in_array($estado, ESTADOS, true)) throw new Fallo('Estado inválido.');
      enEdicion($id, $y['email']);
      $antes = q('SELECT estado FROM cotizaciones WHERE id = ?', [$id])->fetchColumn();
      $s = q('UPDATE cotizaciones SET estado = ?, data = ?, actualizado = ?, actualizado_por = ? WHERE id = ?',
        [$estado, jsonDe($in['data'] ?? []), ahora(), $y['email'], $id]);
      if (!$s->rowCount()) throw new Fallo('La cotización ya no existe.', 404);
      if ($antes !== $estado) anotar($id, $y['email'], 'estado', '', 'Estado: ' . $antes . ' → ' . $estado);
      return ['actualizado' => q('SELECT actualizado FROM cotizaciones WHERE id = ?', [$id])->fetchColumn()];
    }

    case 'cot_eliminar': {
      soloAdmin();
      $id = texto($in['id'] ?? '', 100);
      $s = q('DELETE FROM cotizaciones WHERE id = ?', [$id]);
      if (!$s->rowCount()) throw new Fallo('La cotización ya no existe.', 404);
      q('DELETE FROM historial WHERE cot_id = ?', [$id]);
      q('DELETE FROM bloqueos WHERE cot_id = ?', [$id]);
      return true;
    }

    case 'numero': {
      yo();
      $db = db(); $db->exec('BEGIN IMMEDIATE');
      try {
        q('INSERT INTO contador (id, valor) VALUES (1, 1) ON CONFLICT(id) DO UPDATE SET valor = valor + 1');
        $n = (int)q('SELECT valor FROM contador WHERE id = 1')->fetchColumn();
        $db->exec('COMMIT');
      } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
      return 'COT-' . str_pad((string)$n, 4, '0', STR_PAD_LEFT);
    }

    case 'subir': {
      // Sube cotizaciones guardadas en el equipo o importadas de un respaldo.
      $y = soloAdmin(); $lista = $in['lista'] ?? null;
      if (!is_array($lista) || count($lista) > 5000) throw new Fallo('Lista inválida.');
      $db = db(); $db->exec('BEGIN'); $n = 0; $max = 0;
      try {
        foreach ($lista as $c) {
          if (!is_array($c) || !is_string($c['id'] ?? null)) continue;
          guardarCot($c, $y['email'], !empty($in['sin_reemplazar']));
          $max = max($max, (int)preg_replace('/\D/', '', (string)($c['numero'] ?? '')));
          $n++;
        }
        if ($max) ajustarNumeracion($max);
        $db->exec('COMMIT');
      } catch (Throwable $e) { $db->exec('ROLLBACK'); throw $e; }
      return $n;
    }

    case 'equipo_listar':
      yo();
      return q('SELECT email, nombre, rol FROM miembros ORDER BY creado')->fetchAll();

    case 'equipo_agregar': {
      soloAdmin();
      $mail = correo($in['email'] ?? ''); $pass = clave($in['pass'] ?? ''); $nom = texto($in['nombre'] ?? '');
      if (q('SELECT 1 FROM miembros WHERE email = ?', [$mail])->fetchColumn()) throw new Fallo('Esa persona ya tiene acceso.', 409);
      q("INSERT INTO miembros (email, nombre, rol, pass, creado) VALUES (?,?,'vendedor',?,?)", [$mail, $nom, password_hash($pass, PASSWORD_DEFAULT), ahora()]);
      return true;
    }

    case 'equipo_clave': {
      soloAdmin();
      $mail = correo($in['email'] ?? ''); $pass = clave($in['pass'] ?? '');
      $m = q("SELECT id FROM miembros WHERE email = ? AND rol = 'vendedor'", [$mail])->fetch();
      if (!$m) throw new Fallo('No se encontró ese colaborador.', 404);
      q('UPDATE miembros SET pass = ? WHERE id = ?', [password_hash($pass, PASSWORD_DEFAULT), $m['id']]);
      q('DELETE FROM sesiones WHERE miembro_id = ?', [$m['id']]);
      return true;
    }

    case 'equipo_quitar': {
      soloAdmin();
      $s = q("DELETE FROM miembros WHERE email = ? AND rol = 'vendedor'", [correo($in['email'] ?? '')]);
      if (!$s->rowCount()) throw new Fallo('No se encontró ese colaborador.', 404);
      return true;
    }

    case 'respaldo': {
      soloAdmin();
      $cfg = q('SELECT data FROM config WHERE id = 1')->fetchColumn();
      return [
        'app' => 'acuamaro-cotizador', 'generado' => ahora(),
        'config' => $cfg ? json_decode($cfg, true) : null,
        'cotizaciones' => array_map('filaCot', q('SELECT * FROM cotizaciones ORDER BY creado')->fetchAll()),
        'historial' => q('SELECT cot_id, fecha, por, tipo, motivo, cambios FROM historial ORDER BY id')->fetchAll(),
      ];
    }
  }
  throw new Fallo('Acción desconocida.', 404);
}

/* ---------- arranque ---------- */
try {
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['salud'])) {
    // Revisión rápida: la base abre y queda fuera de la carpeta pública.
    db();
    responder(['base' => 'ok', 'fuera_de_public_html' => strpos(carpetaDatos(), '/public_html/') === false, 'admin_creado' => hayAdmin()]);
  }
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') throw new Fallo('Usa POST.', 405);
  $raw = file_get_contents('php://input', false, null, 0, 20_000_000);
  $in = json_decode($raw ?: '{}', true);
  if (!is_array($in)) throw new Fallo('Datos inválidos.');
  responder(atender((string)($in['accion'] ?? ''), $in));
} catch (Fallo $e) {
  responder($e->getMessage(), $e->http);
} catch (Throwable $e) {
  error_log('acuamaro api: ' . $e->getMessage());
  responder('Error del servidor. Intenta de nuevo.', 500);
}
