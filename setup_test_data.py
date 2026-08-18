import mysql.connector

def setup_test_accounts():
    db_config = {
        'host': '88.150.227.117',
        'user': 'nrktrn_web_admin',
        'password': 'GOeg&*$*657',
        'database': 'nrkindex_trn',
        'port': 3306
    }
    
    try:
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor()
        
        # 1. Setup Test User
        cursor.execute("INSERT IGNORE INTO users (full_name, email, password) VALUES ('Test User', 'test@example.com', 'password123')")
        
        # 2. Setup Test Admin (username: admin_test, password: admin123)
        # Hash generated for admin123: $2b$10$A6GYLMr7SzqWEQhXLbeIX.R.3COLussy6E05HBdTs9wr7u.mF6cEW
        cursor.execute("INSERT IGNORE INTO admins (username, password_hash, region) VALUES ('admin_test', '$2b$10$A6GYLMr7SzqWEQhXLbeIX.R.3COLussy6E05HBdTs9wr7u.mF6cEW', 'HQ')")
        
        conn.commit()
        print("Test User and Test Admin accounts set up successfully.")
        
    except mysql.connector.Error as err:
        print(f"Error: {err}")
    finally:
        if 'conn' in locals() and conn.is_connected():
            conn.close()

if __name__ == "__main__":
    setup_test_accounts()
