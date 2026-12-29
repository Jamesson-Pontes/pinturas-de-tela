ALTER TABLE obras ADD COLUMN estilo TEXT NOT NULL DEFAULT 'auto';
UPDATE obras SET estilo='violino' WHERE id='bf899ed6-4807-4cc7-9a89-cf59af8ae666';
UPDATE obras SET estilo='luar' WHERE id='40b22a63-0612-4e59-89d2-88d0bbf08f63';
UPDATE obras SET estilo='cavaleiro' WHERE id='4bd6f5d3-1daa-4875-8a8b-4a67f1aa5c31';
UPDATE obras SET estilo='estrelas' WHERE id='549887cf-dba3-4f6e-9b33-a54f68f1a5cb';
UPDATE obras SET estilo='aurora' WHERE id='25d87484-2ca0-4eef-9eb4-c66d545bf159';