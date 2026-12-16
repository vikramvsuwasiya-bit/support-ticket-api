process.env.JWT_SECRET = 'test-secret-for-jest-only';
process.env.JWT_EXPIRES_IN = '1h';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Ticket = require('../src/models/Ticket');
const bcrypt = require('bcryptjs');

let mongo;

async function registerAndLogin(name, email, password = 'Password123!') {
  await request(app).post('/api/v1/auth/register').send({ name, email, password }).expect(201);
  const response = await request(app).post('/api/v1/auth/login').send({ email, password }).expect(200);
  return response.body.accessToken;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterEach(async () => {
  await Promise.all([User.deleteMany({}), Ticket.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('a user can register and authenticate', async () => {
  const token = await registerAndLogin('Alice Doe', 'alice@example.com');
  const me = await request(app).get('/api/v1/me').set('Authorization', `Bearer ${token}`).expect(200);

  expect(me.body.user).toMatchObject({ name: 'Alice Doe', email: 'alice@example.com', role: 'user' });
  expect(me.body.user).not.toHaveProperty('passwordHash');
});

test('status endpoint reports API and database health', async () => {
  const response = await request(app).get('/status').expect(200);

  expect(response.body).toMatchObject({
    status: 'operational',
    service: 'Support Ticket API',
    version: '1.0.0',
    database: { status: 'connected' }
  });
  expect(response.body.uptimeSeconds).toEqual(expect.any(Number));
  expect(response.body.timestamp).toEqual(expect.any(String));
});

test('missing token and invalid credentials are rejected', async () => {
  await request(app).get('/api/v1/tickets').expect(401);
  await registerAndLogin('Alice Doe', 'alice@example.com');
  const response = await request(app).post('/api/v1/auth/login').send({ email: 'alice@example.com', password: 'wrong-password' }).expect(401);
  expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
});

test('a user cannot read another users ticket', async () => {
  const aliceToken = await registerAndLogin('Alice Doe', 'alice@example.com');
  const bobToken = await registerAndLogin('Bob Doe', 'bob@example.com');
  const created = await request(app)
    .post('/api/v1/tickets')
    .set('Authorization', `Bearer ${aliceToken}`)
    .send({ title: 'App crashes', description: 'The app crashes when I open the profile screen.' })
    .expect(201);

  await request(app)
    .get(`/api/v1/tickets/${created.body.ticket._id}`)
    .set('Authorization', `Bearer ${bobToken}`)
    .expect(404);
});

test('an admin can update valid ticket statuses and invalid transitions fail', async () => {
  const userToken = await registerAndLogin('Alice Doe', 'alice@example.com');
  const ticket = await request(app)
    .post('/api/v1/tickets')
    .set('Authorization', `Bearer ${userToken}`)
    .send({ title: 'Billing question', description: 'I need help understanding the charge on my invoice.' })
    .expect(201);

  const admin = await User.create({
    name: 'Admin User', email: 'admin@example.com', role: 'admin', passwordHash: await bcrypt.hash('Admin123!', 12)
  });
  const adminLogin = await request(app).post('/api/v1/auth/login').send({ email: admin.email, password: 'Admin123!' }).expect(200);

  await request(app)
    .patch(`/api/v1/tickets/${ticket.body.ticket._id}/status`)
    .set('Authorization', `Bearer ${userToken}`)
    .send({ status: 'IN_PROGRESS' })
    .expect(403);

  await request(app)
    .patch(`/api/v1/tickets/${ticket.body.ticket._id}/status`)
    .set('Authorization', `Bearer ${adminLogin.body.accessToken}`)
    .send({ status: 'RESOLVED' })
    .expect(409);

  const updated = await request(app)
    .patch(`/api/v1/tickets/${ticket.body.ticket._id}/status`)
    .set('Authorization', `Bearer ${adminLogin.body.accessToken}`)
    .send({ status: 'IN_PROGRESS' })
    .expect(200);
  expect(updated.body.ticket.status).toBe('IN_PROGRESS');
});
