-- Schema Update: Create aia_role_sops table for persisting SOP workflows and AI agent comparisons
CREATE TABLE IF NOT EXISTS aia_role_sops (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(255) NOT NULL,
    role_name VARCHAR(255) NOT NULL,
    sop_step VARCHAR(255) NOT NULL,
    human_process TEXT,
    ai_process TEXT,
    recommended_agent VARCHAR(255),
    efficiency_gain VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_sop (category_name, role_name, sop_step)
);
