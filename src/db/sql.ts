export const SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    phone VARCHAR(20) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(80) NOT NULL,
    region VARCHAR(40) NOT NULL DEFAULT 'Finfinnee',
    status ENUM('active','banned') NOT NULL DEFAULT 'active',
    xp INT NOT NULL DEFAULT 0,
    level INT NOT NULL DEFAULT 1,
    streak INT NOT NULL DEFAULT 0,
    puzzles_completed INT NOT NULL DEFAULT 0,
    hidden_from_leaderboard TINYINT(1) NOT NULL DEFAULT 0,
    last_play_date VARCHAR(10) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('owner','editor') NOT NULL DEFAULT 'editor',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id VARCHAR(64) PRIMARY KEY,
    kind ENUM('player','admin') NOT NULL,
    user_id INT NULL,
    admin_id INT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS games (
    id VARCHAR(20) PRIMARY KEY,
    category VARCHAR(20) NOT NULL,
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    timer_seconds INT NOT NULL,
    xp INT NOT NULL,
    difficulty JSON NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS game_settings (
    game_id VARCHAR(20) PRIMARY KEY,
    min_correct INT NOT NULL DEFAULT 0,
    require_full_complete TINYINT(1) NOT NULL DEFAULT 1,
    timeout_xp INT NOT NULL DEFAULT 0,
    win_xp INT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS game_rounds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id VARCHAR(20) NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    won TINYINT(1) NOT NULL,
    score INT NOT NULL DEFAULT 0,
    xp_awarded INT NOT NULL DEFAULT 0,
    time_used INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS word_puzzles (
    id VARCHAR(40) PRIMARY KEY,
    answer VARCHAR(80) NOT NULL,
    tiles JSON NOT NULL,
    prompt_en TEXT NOT NULL,
    prompt_om TEXT NOT NULL,
    prompt_am TEXT NOT NULL,
    xp INT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS word_search_words (
    id INT AUTO_INCREMENT PRIMARY KEY,
    word VARCHAR(20) NOT NULL UNIQUE,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS trivia_questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_en VARCHAR(80) NOT NULL,
    category_om VARCHAR(80) NOT NULL,
    category_am VARCHAR(80) NOT NULL,
    question_en TEXT NOT NULL,
    question_om TEXT NOT NULL,
    question_am TEXT NOT NULL,
    options_en JSON NOT NULL,
    options_om JSON NOT NULL,
    options_am JSON NOT NULL,
    answer INT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS fact_checks (
    id VARCHAR(40) PRIMARY KEY,
    statement_en TEXT NOT NULL,
    statement_om TEXT NOT NULL,
    statement_am TEXT NOT NULL,
    truth TINYINT(1) NOT NULL,
    xp INT NOT NULL DEFAULT 10,
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS jigsaw_scenes (
    id VARCHAR(20) PRIMARY KEY,
    photo_key VARCHAR(20) NOT NULL,
    \`rows\` INT NOT NULL DEFAULT 4,
    cols INT NOT NULL DEFAULT 4,
    loose_count INT NOT NULL DEFAULT 6,
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS picture_bank (
    id VARCHAR(40) PRIMARY KEY,
    photo_key VARCHAR(20) NOT NULL,
    image_url VARCHAR(400) NOT NULL DEFAULT '',
    site_type VARCHAR(20) NOT NULL,
    title_en VARCHAR(120) NOT NULL,
    title_om VARCHAR(120) NOT NULL,
    title_am VARCHAR(120) NOT NULL,
    use_jigsaw TINYINT(1) NOT NULL DEFAULT 1,
    use_picture TINYINT(1) NOT NULL DEFAULT 1,
    use_odd TINYINT(1) NOT NULL DEFAULT 1,
    use_memory TINYINT(1) NOT NULL DEFAULT 1,
    \`rows\` INT NOT NULL DEFAULT 4,
    cols INT NOT NULL DEFAULT 4,
    loose_count INT NOT NULL DEFAULT 6,
    sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS site_settings (
    id INT PRIMARY KEY,
    banner_enabled TINYINT(1) NOT NULL DEFAULT 1,
    maintenance TINYINT(1) NOT NULL DEFAULT 0,
    featured_games JSON NOT NULL,
    slogan VARCHAR(120) NOT NULL,
    source_line VARCHAR(180) NOT NULL,
    current_season INT NOT NULL DEFAULT 1,
    word_search_size INT NOT NULL DEFAULT 10
  )`,
  `CREATE TABLE IF NOT EXISTS prize_campaigns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 0,
    starts_at TIMESTAMP NULL,
    ends_at TIMESTAMP NULL,
    entry_fee_etb INT NOT NULL DEFAULT 0,
    daily_play_cap INT NOT NULL DEFAULT 0,
    qualifying_games JSON NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS prize_tiers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campaign_id INT NOT NULL,
    name VARCHAR(80) NOT NULL,
    value_etb INT NOT NULL DEFAULT 0,
    value_xp INT NOT NULL DEFAULT 0,
    win_chance_percent INT NOT NULL DEFAULT 0,
    daily_stock INT NOT NULL DEFAULT 0,
    remaining_stock INT NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS prize_draws (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    round_id INT NOT NULL,
    campaign_id INT NOT NULL,
    tier_id INT NULL,
    won TINYINT(1) NOT NULL DEFAULT 0,
    payout_status ENUM('none','pending','paid','rejected') NOT NULL DEFAULT 'none',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS reward_catalog (
    id VARCHAR(40) PRIMARY KEY,
    cost INT NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    action VARCHAR(80) NOT NULL,
    table_name VARCHAR(40) NOT NULL,
    before_json JSON NULL,
    after_json JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
];
