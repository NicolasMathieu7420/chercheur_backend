const mongoose = require('mongoose');

// Cache global : réutilisé tant que Vercel garde l'instance en vie
let cached = global._mongoose;
if (!cached) cached = global._mongoose = { promise: null };

async function connectDB() {
  // 1 = connecté → rien à faire
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  // 2 = connexion en cours → on attend celle-là
  if (mongoose.connection.readyState === 2 && cached.promise) {
    return cached.promise;
  }

  // Sinon (déconnecté ou jamais connecté) → on (re)connecte
  cached.promise = mongoose
    .connect(process.env.CONNECTION_STRING, {
      serverSelectionTimeoutMS: 30000,
      maxPoolSize: 5, // évite d'épuiser la limite de connexions du cluster gratuit
    })
    .then((m) => {
      console.log('Database connected');
      return m.connection;
    })
    .catch((err) => {
      cached.promise = null; // indispensable : permet de réessayer à la requête suivante
      throw err;
    });

  return cached.promise;
}

module.exports = connectDB;