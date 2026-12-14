const mongoose = require('mongoose');

// Cache global : évite d'ouvrir une nouvelle connexion à chaque appel
// (utile en serverless, où le module peut être rechargé entre deux requêtes)
const cached = global.mongoose || (global.mongoose = { conn: null, promise: null });

async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!process.env.CONNECTION_STRING) {
    throw new Error('CONNECTION_STRING manquant : vérifie le fichier .env');
  }
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.CONNECTION_STRING, { serverSelectionTimeoutMS: 30000 })
      .then((m) => {
        console.log('Database connected');
        return m;
      })
      .catch((error) => {
        cached.promise = null; // permet de réessayer au prochain appel
        throw error;
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

// Connexion lancée dès le chargement du module (require('./models/connection') dans app.js)
connectDB().catch((error) => console.error('Database connection error:', error.message));

module.exports = { connectDB };
