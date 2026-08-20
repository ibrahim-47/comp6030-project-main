import request from 'supertest';
import { expect, test, describe, beforeEach, afterAll } from 'vitest';
import app from '../index.js';
import db from '../db.js';

describe('POST /register', () => {
  const testEmail = 'testbackend@example.com';
  let server;

  // Start a local testing server instance on an ephemeral port before tests run
  beforeEach(async () => {
    server = app.listen(0); // 0 lets the OS pick any random open port automatically
    await db.promise().query('DELETE FROM users WHERE email = ?', [testEmail]);
  });

  // Clean up and close down the server instance after each individual test finishes
  afterAll(async () => {
    if (server) await server.close();
    if (db.promise) await db.promise().end();
  });

  // TEST 1: Successful Registration
  test('should successfully register a new user', async () => {
    const newUser = {
      first_name: 'John',
      surname: 'Doe',
      email: testEmail,
      password: 'SecurePassword123',
      fitness_goal: 'Build Muscle',
      preferred_time: 'Morning',
      experience_level: 'Intermediate'
    };

    const response = await request(server)
      .post('/register')
      .send(newUser);

    expect(response.status).toBe(201); 
    expect(response.body).toHaveProperty('message');
  });

  // TEST 2: Duplicate Prevention
  test('should return 400 error if email already exists', async () => {
    const duplicateUser = {
      first_name: 'Jane',
      surname: 'Doe',
      email: testEmail,
      password: 'AnotherPassword123',
      fitness_goal: 'Cardio',
      preferred_time: 'Evening',
      experience_level: 'Beginner'
    };

    await request(server).post('/register').send(duplicateUser);

    const response = await request(server)
      .post('/register')
      .send(duplicateUser);

    expect(response.status).toBe(409); 
    expect(response.body.message).toBe('Email already exists'); 
  });
});