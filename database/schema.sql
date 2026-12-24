-- UniEvents database tables (created automatically on the first request).
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('student','organizer','admin') NOT NULL DEFAULT 'student',
  faculty VARCHAR(40) NOT NULL DEFAULT '-',
  year VARCHAR(2) NOT NULL DEFAULT '-',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS events (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  description VARCHAR(1000) NOT NULL,
  category VARCHAR(30) NOT NULL,
  faculty VARCHAR(40) NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  hall VARCHAR(60) NOT NULL,
  capacity INT UNSIGNED NOT NULL,
  deadline DATE NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  owner_id INT UNSIGNED NOT NULL,
  INDEX idx_events_date (date),
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS registrations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  status ENUM('confirmed','waitlist') NOT NULL,
  attended TINYINT(1) NOT NULL DEFAULT 0,
  ticket VARCHAR(40) NOT NULL UNIQUE,
  UNIQUE KEY one_per_student (event_id, user_id),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS login_attempts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  attempt_key VARCHAR(180) NOT NULL,
  attempted_at INT UNSIGNED NOT NULL,
  INDEX idx_attempt (attempt_key, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
