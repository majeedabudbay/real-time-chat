db = db.getSiblingDB('chatapp');

db.createCollection('users');

db.users.insertMany([
  {
    username: 'alice',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    displayName: 'Alice',
    createdAt: new Date()
  },
  {
    username: 'bob',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    displayName: 'Bob',
    createdAt: new Date()
  }
]);

db.createCollection('messages');

db.messages.createIndex({ timestamp: -1 });
db.users.createIndex({ username: 1 });

print('Database initialized with pre-defined users: alice and bob (password: password123)');
print('Messages collection created with timestamp index');