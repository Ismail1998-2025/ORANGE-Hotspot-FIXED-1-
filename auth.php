<?php
define('MIKROTIK_IP', "213.244.94.117");
define('MIKROTIK_USER', "admin");
define('MIKROTIK_PASS', "102030");
define('DB_FILE', __DIR__ . '/database.db');

header('Content-Type: application/json; charset=utf-8');
error_reporting(E_ALL);
ini_set('display_errors', 0);

initializeDatabase();

$action = isset($_GET['action']) ? $_GET['action'] : '';

switch($action) {
    case 'authenticate':
        authenticateUser();
        break;
    case 'get-stats':
        getStats();
        break;
    case 'add-card':
        addCard();
        break;
    default:
        echo json_encode(['error' => 'Invalid action']);
}

function authenticateUser() {
    $data = json_decode(file_get_contents("php://input"), true);
    $cardNumber = $data['cardNumber'] ?? '';
    $pinCode = $data['pinCode'] ?? '';

    if (empty($cardNumber) || empty($pinCode)) {
        echo json_encode(['success' => false, 'message' => 'بيانات غير كاملة']);
        return;
    }

    $db = new SQLite3(DB_FILE);
    $result = $db->querySingle(
        "SELECT * FROM cards WHERE card_number = '" . $db->escapeString($cardNumber) . 
        "' AND pin_code = '" . $db->escapeString($pinCode) . "'",
        true
    );
    $db->close();

    if ($result && $result['status'] == 'active') {
        recordLogin($cardNumber);

        echo json_encode([
            'success' => true,
            'message' => 'تم التحقق بنجاح',
            'redirect' => 'status.html'
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'البطاقة غير صحيحة أو منتهية']);
    }
}

function addCard() {
    $data = json_decode(file_get_contents("php://input"), true);

    $db = new SQLite3(DB_FILE);
    $db->exec("INSERT OR IGNORE INTO cards (card_number, pin_code, data_limit, status, created_at) 
              VALUES ('" . $db->escapeString($data['card_number'] ?? '') . "', 
                      '" . $db->escapeString($data['pin_code'] ?? '') . "',
                      '" . $db->escapeString($data['data_limit'] ?? '5GB') . "',
                      'active',
                      datetime('now'))");
    $db->close();

    echo json_encode(['success' => true, 'message' => 'تمت إضافة البطاقة']);
}

function recordLogin($cardNumber) {
    $db = new SQLite3(DB_FILE);
    $db->exec("INSERT INTO logins (card_number, login_time) VALUES ('" . 
              $db->escapeString($cardNumber) . "', datetime('now'))");
    $db->close();
}

function getStats() {
    $db = new SQLite3(DB_FILE);

    $totalCards = $db->querySingle("SELECT COUNT(*) FROM cards") ?? 0;
    $usedCards = $db->querySingle("SELECT COUNT(*) FROM logins") ?? 0;
    $activeCards = $db->querySingle("SELECT COUNT(*) FROM cards WHERE status = 'active'") ?? 0;

    $db->close();

    echo json_encode([
        'totalCards' => $totalCards,
        'usedCards' => $usedCards,
        'activeCards' => $activeCards
    ]);
}

function initializeDatabase() {
    if (file_exists(DB_FILE)) {
        return;
    }

    $db = new SQLite3(DB_FILE);

    $db->exec("CREATE TABLE cards (
        id INTEGER PRIMARY KEY,
        card_number TEXT UNIQUE,
        pin_code TEXT,
        data_limit TEXT,
        status TEXT DEFAULT 'active',
        created_at DATETIME
    )");

    $db->exec("CREATE TABLE logins (
        id INTEGER PRIMARY KEY,
        card_number TEXT,
        login_time DATETIME
    )");

    $db->close();
}
?>
