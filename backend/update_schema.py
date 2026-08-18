import mysql.connector

try:
    conn = mysql.connector.connect(
        host='88.150.227.117',
        user='nrktrn_web_admin',
        password='GOeg&*$*657',
        database='nrkindex_trn',
        port=3306
    )
    cursor = conn.cursor()
    
    # Try adding creator_name to AIA_AGENT
    try:
        cursor.execute("ALTER TABLE AIA_AGENT ADD COLUMN creator_name VARCHAR(255)")
        print("Added creator_name to AIA_AGENT")
    except Exception as e:
        print(f"AIA_AGENT update skipped: {e}")

    # Try adding creator_name to APPLICATION_MAIN_LIST
    try:
        cursor.execute("ALTER TABLE APPLICATION_MAIN_LIST ADD COLUMN creator_name VARCHAR(255)")
        print("Added creator_name to APPLICATION_MAIN_LIST")
    except Exception as e:
        print(f"APPLICATION_MAIN_LIST update skipped: {e}")

    conn.commit()
    conn.close()
    print("Database updates completed.")
except Exception as e:
    print(f"Error: {e}")
