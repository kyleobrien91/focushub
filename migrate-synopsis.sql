ALTER TABLE books ADD COLUMN synopsis TEXT;

UPDATE books SET synopsis = 'Oliver Burkeman explores why our obsession with squeezing everything into a finite ~4,000-week lifespan creates anxiety, and how embracing our limits leads to calmer, more meaningful focus.' WHERE title = 'Four Thousand Weeks';
UPDATE books SET synopsis = 'Ryland Grace wakes up alone on a spaceship light-years from Earth with amnesia, tasked with solving an extinction-level threat to the sun alongside an unexpected alien ally.' WHERE title = 'Project Hail Mary';
UPDATE books SET synopsis = 'James Clear breaks down how tiny 1% daily adjustments, environment design, and identity-based habits compound into lasting behavioral change without relying on willpower.' WHERE title = 'Atomic Habits';
UPDATE books SET synopsis = 'Licensed therapist KC Davis offers a compassionate, shame-free guide to managing housework and daily care tasks when you are overwhelmed, burned out, or neurodivergent.' WHERE title = 'How to Keep House While Drowning';
UPDATE books SET synopsis = 'Legendary music producer Rick Rubin distills decades of creative wisdom into short, meditative reflections on noticing, experimentation, and finishing creative work.' WHERE title = 'The Creative Act';
UPDATE books SET synopsis = 'Johann Hari investigates why modern attention spans are fracturing—from tech design and sleep loss to stress—and what individuals and societies can do to reclaim deep focus.' WHERE title = 'Stolen Focus';
UPDATE books SET synopsis = 'Piranesi lives in an endless labyrinthine House of classical halls and crashing tides, documenting its wonders until cryptic messages reveal a hidden truth about his identity.' WHERE title = 'Piranesi';
UPDATE books SET synopsis = 'Cal Newport argues against performative busyness and lays out three principles—do fewer things, work at a natural pace, and obsess over quality—for sustainable output.' WHERE title = 'Slow Productivity';
