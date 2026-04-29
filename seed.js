const db = require('./config/db');
const bcrypt = require('bcrypt');

async function seedData() {
  try {
    console.log('🌱 Starting database seeding...');

    console.log('🏗️ Creating verification tables if they do not exist...');
    await db.promise().query(`
      CREATE TABLE IF NOT EXISTS translator_documents (
          id INT AUTO_INCREMENT PRIMARY KEY,
          translator_id INT NOT NULL,
          document_type VARCHAR(50) NOT NULL,
          file_url VARCHAR(255) NOT NULL,
          status VARCHAR(20) DEFAULT 'pending',
          uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await db.promise().query(`
      CREATE TABLE IF NOT EXISTS verification_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          translator_id INT NOT NULL UNIQUE,
          name VARCHAR(100),
          email VARCHAR(100),
          city VARCHAR(100),
          status VARCHAR(20) DEFAULT 'pending',
          requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Seed users first
    console.log('📝 Seeding users...');
    const hashedPassword = await bcrypt.hash('password123', 10);

    await db.promise().query(`
      INSERT INTO users (name, email, password, role, city, verified) VALUES
      ('Rajesh Kumar', 'rajesh.kumar@example.com', '${hashedPassword}', 'user', 'Delhi', 1),
      ('Priya Sharma', 'priya.sharma@example.com', '${hashedPassword}', 'user', 'Mumbai', 1),
      ('Amit Singh', 'amit.singh@example.com', '${hashedPassword}', 'translator', 'Delhi', 1),
      ('Sneha Patel', 'sneha.patel@example.com', '${hashedPassword}', 'translator', 'Mumbai', 1),
      ('Vikram Joshi', 'vikram.joshi@example.com', '${hashedPassword}', 'host', 'Jaipur', 1),
      ('Kavita Rao', 'kavita.rao@example.com', '${hashedPassword}', 'translator', 'Bangalore', 1),
      ('Arjun Mehta', 'arjun.mehta@example.com', '${hashedPassword}', 'user', 'Chennai', 1),
      ('Meera Iyer', 'meera.iyer@example.com', '${hashedPassword}', 'translator', 'Kolkata', 1),
      ('Rohan Gupta', 'rohan.gupta@example.com', '${hashedPassword}', 'host', 'Pune', 1),
      ('Admin User', 'admin@travaalay.com', '${hashedPassword}', 'admin', 'Delhi', 1)
    `);
    console.log('✅ Users seeded successfully');

    // Seed translators with profiles that align with the app's matching logic.
    // The Flutter matcher currently defaults most tourists to English + Hindi
    // with a budget around Rs.300/hour, so these translators are seeded to
    // overlap on language and remain price-compatible.
    console.log('🎯 Seeding translators...');
    await db.promise().query(`
      INSERT INTO translators (user_id, phone, bio, profileImage, charges) VALUES
      (3, '+91-9876543210', 'Delhi-based heritage translator fluent in English, Hindi and Punjabi. Great fit for city tours, museums and local food walks.', 'translator1.jpg', '300'),
      (4, '+91-9876543211', 'Mumbai translator for English and Hindi speaking tourists, with extra Marathi support for local transport and markets.', 'translator2.jpg', '320'),
      (6, '+91-9876543212', 'Bangalore guide-translator covering English, Hindi, Kannada and Tamil for travellers who want flexible South India support.', 'translator3.jpg', '280'),
      (8, '+91-9876543213', 'Kolkata cultural translator fluent in English, Hindi and Bengali, ideal for festival visits and city heritage experiences.', 'translator4.jpg', '310')
    `);
    console.log('✅ Translators seeded successfully');

    // Seed user languages. Every seeded translator includes English + Hindi so
    // they match the app's default tourist language set out of the box.
    console.log('🌍 Seeding user languages...');
    await db.promise().query(`
      INSERT INTO user_languages (user_id, language) VALUES
      (3, 'English'), (3, 'Hindi'), (3, 'Punjabi'),
      (4, 'English'), (4, 'Hindi'), (4, 'Marathi'),
      (6, 'English'), (6, 'Hindi'), (6, 'Kannada'), (6, 'Tamil'),
      (8, 'English'), (8, 'Hindi'), (8, 'Bengali'),
      (1, 'English'), (1, 'Hindi'),
      (2, 'English'), (2, 'Hindi'),
      (7, 'English'), (7, 'Tamil')
    `);
    console.log('✅ User languages seeded successfully');

    // Seed packages (stargazing packages)
    console.log('📦 Seeding packages...');
    await db.promise().query(`
      INSERT INTO packages (host_id, category, title, description, price, location, telescopeProvided, bestViewingTime, weatherDep, stargazingStatus, event_date, event_time, imageUrl, createdAt) VALUES
      (5, 'Stargazing', 'Delhi Night Sky Tour', 'Experience the wonders of the night sky from the heart of Delhi', '2500', 'Delhi', 1, '9:00 PM - 11:00 PM', 'Clear sky required', 'Excellent', '2024-02-15 21:00:00', '9:00 PM', 'delhi-stars.jpg', NOW()),
      (9, 'Stargazing', 'Jaipur Desert Stars', 'Stargazing in the Thar Desert with traditional Rajasthani hospitality', '3500', 'Jaipur', 1, '8:00 PM - 10:30 PM', 'Clear weather preferred', 'Excellent', '2024-02-20 20:00:00', '8:00 PM', 'jaipur-desert-stars.jpg', NOW()),
      (5, 'Stargazing', 'Mumbai Skyline Stars', 'Urban stargazing from Marine Drive with telescope', '2000', 'Mumbai', 1, '8:30 PM - 10:30 PM', 'Low light pollution areas', 'Good', '2024-02-18 20:30:00', '8:30 PM', 'mumbai-skyline.jpg', NOW()),
      (9, 'Stargazing', 'Pune Observatory Night', 'Professional stargazing session at Pune observatory', '1800', 'Pune', 0, '7:00 PM - 9:00 PM', 'Weather dependent', 'Excellent', '2024-02-22 19:00:00', '7:00 PM', 'pune-observatory.jpg', NOW()),
      (5, 'Stargazing', 'Bangalore Tech Park Stars', 'Stargazing from Bangalore tech parks', '2200', 'Bangalore', 1, '8:00 PM - 10:00 PM', 'Clear sky', 'Good', '2024-02-25 20:00:00', '8:00 PM', 'bangalore-tech-stars.jpg', NOW())
    `);
    console.log('✅ Packages seeded successfully');

    // Seed events
    console.log('🎪 Seeding events...');
    await db.promise().query(`
      INSERT INTO events (title, description, event_date, mediaPath) VALUES
      ('Holi Festival 2024', 'Celebrate the festival of colors in Delhi with traditional music and dance', '2024-03-14 10:00:00', 'holi-festival.jpg'),
      ('Diwali Celebration', 'Experience the festival of lights in Mumbai with fireworks and cultural shows', '2024-11-12 18:00:00', 'diwali-celebration.jpg'),
      ('Durga Puja Festival', 'Traditional Bengali festival in Kolkata with pandals and cultural programs', '2024-10-15 16:00:00', 'durga-puja.jpg'),
      ('Pushkar Camel Fair', 'Annual camel fair in Rajasthan with traditional trading and cultural events', '2024-11-21 09:00:00', 'pushkar-fair.jpg'),
      ('Ganesh Chaturthi', 'Festival celebrating Lord Ganesha in Pune with processions and decorations', '2024-09-07 14:00:00', 'ganesh-chaturthi.jpg'),
      ('Onam Festival', 'Harvest festival in Kerala with traditional boat races and feasts', '2024-08-15 11:00:00', 'onam-festival.jpg')
    `);
    console.log('✅ Events seeded successfully');

    // Seed blogs
    console.log('📝 Seeding blogs...');
    await db.promise().query(`
      INSERT INTO blogs (title, description, blog_date, image) VALUES
      ('Exploring the Golden Triangle', 'A comprehensive guide to Delhi, Agra, and Jaipur - the golden triangle of India', '2024-01-15', 'golden-triangle.jpg'),
      ('Monsoon Magic in Kerala', 'Experience the backwaters and hill stations during monsoon season', '2024-01-20', 'kerala-monsoon.jpg'),
      ('Spiritual Journey in Varanasi', 'Discover the spiritual capital of India and its ancient traditions', '2024-01-25', 'varanasi-ghats.jpg'),
      ('Wildlife Safari in Ranthambore', 'Tiger spotting and wildlife adventure in Rajasthan', '2024-02-01', 'ranthambore-tiger.jpg'),
      ('Beach Paradise in Goa', 'Sun, sand, and seafood - the perfect beach vacation', '2024-02-05', 'goa-beaches.jpg'),
      ('Cultural Heritage of Hampi', 'Explore the UNESCO World Heritage site and Vijayanagara ruins', '2024-02-10', 'hampi-ruins.jpg')
    `);
    console.log('✅ Blogs seeded successfully');

    // Seed user verifications
    console.log('✅ Seeding user verifications...');
    await db.promise().query(`
      INSERT INTO user_verifications (user_id, document_type, document_number, document_image, status, created_at) VALUES
      (3, 'Passport', 'P1234567', 'passport-amit.jpg', 'Approved', NOW()),
      (4, 'Aadhaar Card', '1234-5678-9012', 'aadhaar-sneha.jpg', 'Approved', NOW()),
      (5, 'Driving License', 'DL-DEL-2024-001', 'dl-vikram.jpg', 'Approved', NOW()),
      (6, 'PAN Card', 'ABCDE1234F', 'pan-kavita.jpg', 'Pending', NOW()),
      (8, 'Voter ID', 'VOT-KOL-789012', 'voter-meera.jpg', 'Approved', NOW()),
      (9, 'Business License', 'BL-PUN-456789', 'business-rohan.jpg', 'Pending', NOW()),
      (10, 'Translator Certificate', 'TC-DEL-111222', 'cert-admin.jpg', 'Approved', NOW())
    `);
    console.log('✅ User verifications seeded successfully');

    // Seed host bookings
    console.log('🏨 Seeding host bookings...');
    await db.promise().query(`
      INSERT INTO host_bookings (package_id, traveler_name, traveler_email, traveler_phone, booking_date, status) VALUES
      (1, 'John Smith', 'john@example.com', '+1-555-0123', '2024-02-10', 'Confirmed'),
      (2, 'Emma Wilson', 'emma@example.com', '+1-555-0124', '2024-02-12', 'Pending'),
      (3, 'Michael Brown', 'michael@example.com', '+1-555-0125', '2024-02-08', 'Confirmed'),
      (4, 'Sarah Davis', 'sarah@example.com', '+1-555-0126', '2024-02-14', 'Cancelled'),
      (5, 'David Johnson', 'david@example.com', '+1-555-0127', '2024-02-16', 'Confirmed')
    `);
    console.log('✅ Host bookings seeded successfully');

    // Seed translator bookings
    console.log('🗣️ Seeding translator bookings...');
    await db.promise().query(`
      INSERT INTO translator_bookings (translator_id, tourist_name, booking_date, language, status) VALUES
      (1, 'Alice Cooper', '2024-02-11', 'English', 'Confirmed'),
      (2, 'Bob Marley', '2024-02-13', 'Hindi', 'Pending'),
      (3, 'Charlie Brown', '2024-02-09', 'Hindi', 'Confirmed'),
      (4, 'Diana Ross', '2024-02-15', 'English', 'Confirmed')
    `);
    console.log('✅ Translator bookings seeded successfully');

    // Seed sessions
    console.log('🔑 Seeding sessions...');
    await db.promise().query(`
      INSERT INTO sessions (user_id, token, expiresAt) VALUES
      (1, 'session-token-12345', DATE_ADD(NOW(), INTERVAL 7 DAY)),
      (2, 'session-token-67890', DATE_ADD(NOW(), INTERVAL 7 DAY)),
      (3, 'session-token-abcde', DATE_ADD(NOW(), INTERVAL 7 DAY)),
      (5, 'session-token-fghij', DATE_ADD(NOW(), INTERVAL 7 DAY)),
      (10, 'admin-session-token', DATE_ADD(NOW(), INTERVAL 7 DAY))
    `);
    console.log('✅ Sessions seeded successfully');

    console.log('🎉 Database seeding completed successfully!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seedData();
