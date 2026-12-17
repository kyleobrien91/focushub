ALTER TABLE books ADD COLUMN cover_url TEXT;

UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/11990973-M.jpg' WHERE title = 'Four Thousand Weeks';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/11200092-M.jpg' WHERE title = 'Project Hail Mary';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/12539702-M.jpg' WHERE title = 'Atomic Habits';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/13778726-M.jpg' WHERE title = 'How to Keep House While Drowning';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/13316390-M.jpg' WHERE title = 'The Creative Act';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/12664855-M.jpg' WHERE title = 'Stolen Focus';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/10226290-M.jpg' WHERE title = 'Piranesi';
UPDATE books SET cover_url = 'https://covers.openlibrary.org/b/id/14545976-M.jpg' WHERE title = 'Slow Productivity';
