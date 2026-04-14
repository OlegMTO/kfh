<?php
// install.php - Скрипт установки базы данных
require_once 'config.php';

try {
    // Создание таблицы сообщений
    $sql = "CREATE TABLE IF NOT EXISTS messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_name VARCHAR(100) NOT NULL,
        message_text TEXT,
        file_path VARCHAR(255),
        file_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        parent_id INT DEFAULT NULL,
        INDEX(created_at),
        INDEX(parent_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    
    $pdo->exec($sql);
    
    // Создание таблицы пользователей (для будущего расширения)
    $sql = "CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        avatar VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    
    $pdo->exec($sql);
    
    echo "✅ База данных успешно установлена!<br>";
    echo "Таблицы 'messages' и 'users' созданы.<br>";
    echo "<br><strong>Важно:</strong> Удалите файл install.php после установки в целях безопасности!";
    
} catch (PDOException $e) {
    echo "❌ Ошибка при установке базы данных: " . $e->getMessage();
}
?>
