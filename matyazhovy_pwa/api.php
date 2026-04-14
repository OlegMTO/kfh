<?php
// api.php - API для работы с сообщениями
header('Content-Type: application/json');
require_once 'config.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

try {
    switch ($action) {
        case 'get_messages':
            // Получение всех сообщений
            $stmt = $pdo->query("SELECT * FROM messages ORDER BY created_at DESC LIMIT 100");
            $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(['success' => true, 'messages' => array_reverse($messages)]);
            break;
            
        case 'send_message':
            // Отправка сообщения
            if ($method !== 'POST') {
                throw new Exception('Метод не разрешен');
            }
            
            $userName = $_POST['user_name'] ?? 'Аноним';
            $messageText = $_POST['message_text'] ?? '';
            $parentId = $_POST['parent_id'] ?? null;
            $filePath = null;
            $fileType = null;
            
            // Обработка загруженного файла
            if (isset($_FILES['file']) && $_FILES['file']['error'] === UPLOAD_ERR_OK) {
                $file = $_FILES['file'];
                
                if ($file['size'] > MAX_FILE_SIZE) {
                    throw new Exception('Файл слишком большой');
                }
                
                $finfo = new finfo(FILEINFO_MIME_TYPE);
                $mimeType = $finfo->file($file['tmp_name']);
                
                if (!in_array($mimeType, ALLOWED_TYPES)) {
                    throw new Exception('Недопустимый тип файла');
                }
                
                $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
                $newFileName = uniqid() . '_' . time() . '.' . $extension;
                $destination = UPLOAD_DIR . $newFileName;
                
                if (!move_uploaded_file($file['tmp_name'], $destination)) {
                    throw new Exception('Ошибка при загрузке файла');
                }
                
                $filePath = 'uploads/' . $newFileName;
                $fileType = $mimeType;
            }
            
            if (empty($messageText) && empty($filePath)) {
                throw new Exception('Сообщение или файл должны быть указаны');
            }
            
            $stmt = $pdo->prepare("INSERT INTO messages (user_name, message_text, file_path, file_type, parent_id) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([$userName, $messageText, $filePath, $fileType, $parentId]);
            
            $messageId = $pdo->lastInsertId();
            $stmt = $pdo->prepare("SELECT * FROM messages WHERE id = ?");
            $stmt->execute([$messageId]);
            $newMessage = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode(['success' => true, 'message' => $newMessage]);
            break;
            
        case 'delete_message':
            // Удаление сообщения (только для админа в будущем)
            if ($method !== 'POST') {
                throw new Exception('Метод не разрешен');
            }
            
            $messageId = $_POST['id'] ?? null;
            if (!$messageId) {
                throw new Exception('ID сообщения не указан');
            }
            
            // Получение файла для удаления
            $stmt = $pdo->prepare("SELECT file_path FROM messages WHERE id = ?");
            $stmt->execute([$messageId]);
            $message = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($message && $message['file_path']) {
                $fullPath = __DIR__ . '/' . $message['file_path'];
                if (file_exists($fullPath)) {
                    unlink($fullPath);
                }
            }
            
            $stmt = $pdo->prepare("DELETE FROM messages WHERE id = ?");
            $stmt->execute([$messageId]);
            
            echo json_encode(['success' => true]);
            break;
            
        default:
            throw new Exception('Неизвестное действие');
    }
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>
