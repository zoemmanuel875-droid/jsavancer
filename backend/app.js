const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const employeRoutes = require('./routes/employes');
const congeRoutes = require('./routes/conges');
const absenceRoutes = require('./routes/absences');
const departementRoutes = require('./routes/departements');
const typeCongeRoutes = require('./routes/types-conges');
const dashboardRoutes = require('./routes/dashboard');
const rapportsRoutes = require('./routes/rapports');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: function (origin, callback) {
    // Allow all localhost origins with any port
    if (!origin || /^http:\/\/localhost(:\d+)?$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/employes', employeRoutes);
app.use('/api/conges', congeRoutes);
app.use('/api/absences', absenceRoutes);
app.use('/api/departements', departementRoutes);
app.use('/api/types-conges', typeCongeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/rapports', rapportsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Erreur interne du serveur' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});