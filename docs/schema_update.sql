-- Create APPLICATION_MAIN_LIST table
CREATE TABLE IF NOT EXISTS APPLICATION_MAIN_LIST (
    ID INT AUTO_INCREMENT PRIMARY KEY,
    APP_NAME VARCHAR(255) NOT NULL,
    DESCRIPTION TEXT,
    GITHUB_LINK VARCHAR(500),
    BRD_DOC TEXT,
    TRD_DOC TEXT,
    USE_CASES TEXT,
    USER_STORIES TEXT,
    INSTALL_INSTRUCTIONS TEXT
);

-- Create CATEGORY_APP_MAPPING table
CREATE TABLE IF NOT EXISTS CATEGORY_APP_MAPPING (
    ID INT AUTO_INCREMENT PRIMARY KEY,
    CATEGORY_ID INT,
    APP_ID INT,
    FOREIGN KEY (CATEGORY_ID) REFERENCES KF_CATEGORY(ID),
    FOREIGN KEY (APP_ID) REFERENCES APPLICATION_MAIN_LIST(ID)
);

-- Sample Data for a Restaurant Category
-- Note: Replace CATEGORY_ID with actual ID from KF_CATEGORY table (e.g., 1)
INSERT INTO APPLICATION_MAIN_LIST (APP_NAME, DESCRIPTION, GITHUB_LINK, BRD_DOC, TRD_DOC, USE_CASES, USER_STORIES, INSTALL_INSTRUCTIONS)
VALUES 
('Smart POS System', 'An open-source Point of Sale system for restaurants featuring inventory management and billing.', 'https://github.com/example/smart-pos', '# BRD for Smart POS\nBusiness requirements for modern billing.', '# TRD for Smart POS\nDetailed architecture and DB schema.', 'UC1: Process Order, UC2: Generate Bill', 'US1: As a cashier, I want to apply discounts.', 'Step 1: npm install\nStep 2: Setup .env\nStep 3: npm run dev'),
('Digital Menu & Ordering', 'QR code based menu system for contact-less ordering.', 'https://github.com/example/digital-menu', '# BRD for Digital Menu\nCustomer-centric digital menu requirements.', '# TRD for Digital Menu\nReact-based frontend with Node.js backend.', 'UC1: Scan QR, UC2: Place Order', 'US1: As a customer, I want to see images of dishes.', 'Step 1: Clone repo\nStep 2: Configure MongoDB\nStep 3: Deploy to Vercel');

-- Example mapping (Assuming Category ID 1 is Restaurant)
-- INSERT INTO CATEGORY_APP_MAPPING (CATEGORY_ID, APP_ID) VALUES (1, 1), (1, 2);
