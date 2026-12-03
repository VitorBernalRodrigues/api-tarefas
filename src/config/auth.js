import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';

let auth;

// O Better Auth precisa do banco já conectado, por isso é criado depois do conectar()
export function iniciarAuth(db) {
  auth = betterAuth({
    database: mongodbAdapter(db),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    trustedOrigins: [process.env.CORS_ORIGIN || 'http://localhost:5173'],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
  });
  return auth;
}

export function obterAuth() {
  if (!auth) throw new Error('Better Auth ainda não foi iniciado. Chame iniciarAuth(db) antes.');
  return auth;
}
