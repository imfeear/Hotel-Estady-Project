/*
 * Migração manual para bancos criados antes da normalização de e-mail.
 * Execute com o mesmo banco da aplicação:
 * mongosh "$MONGO_URI" database/migrations/normalize-user-emails.js
 */
const duplicates = db.users
  .aggregate([
    { $project: { normalizedEmail: { $toLower: { $trim: { input: '$email' } } } } },
    { $group: { _id: '$normalizedEmail', ids: { $push: '$_id' }, count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
  ])
  .toArray();

if (duplicates.length) {
  printjson({ error: 'Colisões encontradas. Resolva-as antes da normalização.', duplicates });
  throw new Error('Migração interrompida para preservar a restrição de e-mail único.');
}

const result = db.users.updateMany(
  {},
  [{ $set: { email: { $toLower: { $trim: { input: '$email' } } } } }],
);
printjson({ matched: result.matchedCount, modified: result.modifiedCount });
