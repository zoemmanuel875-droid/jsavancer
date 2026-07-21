CREATE TABLE IF NOT EXISTS departements (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(150) NOT NULL
);

CREATE TABLE IF NOT EXISTS employes (
    id SERIAL PRIMARY KEY,
    matricule VARCHAR(50) UNIQUE,
    nom VARCHAR(100),
    prenom VARCHAR(100),
    sexe VARCHAR(20),
    date_naissance DATE,
    telephone VARCHAR(20),
    email VARCHAR(255),
    adresse TEXT,
    poste VARCHAR(100),
    date_embauche DATE,
    departement_id INTEGER REFERENCES departements(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS types_conges (
    id SERIAL PRIMARY KEY,
    libelle VARCHAR(100) NOT NULL,
    duree_max INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS conges (
    id SERIAL PRIMARY KEY,
    employe_id INTEGER REFERENCES employes(id) ON DELETE CASCADE,
    type_conge_id INTEGER REFERENCES types_conges(id) ON DELETE SET NULL,
    date_debut DATE NOT NULL,
    date_fin DATE NOT NULL,
    motif TEXT,
    statut VARCHAR(50) DEFAULT 'en_attente',
    date_demande DATE DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS absences (
    id SERIAL PRIMARY KEY,
    employe_id INTEGER REFERENCES employes(id) ON DELETE CASCADE,
    date_absence DATE NOT NULL,
    motif TEXT,
    justification TEXT,
    statut VARCHAR(50) DEFAULT 'en_attente'
);

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'employe',
    employe_id INTEGER UNIQUE REFERENCES employes(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_employes_departement_id ON employes(departement_id);
CREATE INDEX IF NOT EXISTS idx_conges_employe_id ON conges(employe_id);
CREATE INDEX IF NOT EXISTS idx_conges_type_conge_id ON conges(type_conge_id);
CREATE INDEX IF NOT EXISTS idx_absences_employe_id ON absences(employe_id);
CREATE INDEX IF NOT EXISTS idx_users_employe_id ON users(employe_id);
