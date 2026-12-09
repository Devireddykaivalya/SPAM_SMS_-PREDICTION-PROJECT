-- SMS GUARD MySQL Database Schema
CREATE DATABASE IF NOT EXISTS sms_guard CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sms_guard;

CREATE TABLE IF NOT EXISTS sms_detections (
    id VARCHAR(20) PRIMARY KEY,
    message_text TEXT NOT NULL,
    prediction ENUM('Spam', 'Ham') NOT NULL,
    spam_probability DECIMAL(5, 2) NOT NULL,
    ham_probability DECIMAL(5, 2) NOT NULL,
    threshold_used DECIMAL(5, 2) NOT NULL DEFAULT 50.00,
    top_tokens_json JSON NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sms_detections_prediction (prediction),
    INDEX idx_sms_detections_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS detection_settings (
    id INT PRIMARY KEY DEFAULT 1,
    spam_threshold INT NOT NULL DEFAULT 50,
    sensitivity_mode VARCHAR(20) NOT NULL DEFAULT 'Balanced',
    preprocessing_json JSON NOT NULL,
    custom_keywords_json JSON NOT NULL,
    behavior_json JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO detection_settings (
    id,
    spam_threshold,
    sensitivity_mode,
    preprocessing_json,
    custom_keywords_json,
    behavior_json
) VALUES (
    1,
    50,
    'Balanced',
    JSON_OBJECT(
        'lowercaseNormalization', TRUE,
        'urlPhoneTagging', TRUE,
        'punctuationRemoval', TRUE,
        'stopwordFiltering', FALSE
    ),
    JSON_ARRAY('kyc', 'lottery', 'claim now'),
    JSON_OBJECT(
        'autoSaveHistory', FALSE,
        'showExplainabilityByDefault', TRUE,
        'defaultAnalyticsRange', '30d'
    )
);
