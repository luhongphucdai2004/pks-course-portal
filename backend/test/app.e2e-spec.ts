import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('GET /api returns status ok', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('GET / without the api prefix returns 404', () => {
    return request(app.getHttpServer()).get('/').expect(404);
  });

  it('unknown route returns 404 in the shared error format', () => {
    return request(app.getHttpServer())
      .get('/api/khong-ton-tai')
      .expect(404)
      .expect({
        success: false,
        statusCode: 404,
        message: 'Không tìm thấy đường dẫn GET /api/khong-ton-tai',
        errors: [],
      });
  });

  it('malformed JSON body returns 400 in the shared error format', () => {
    return request(app.getHttpServer())
      .post('/api')
      .set('Content-Type', 'application/json')
      .send('{"email": ')
      .expect(400)
      .expect({
        success: false,
        statusCode: 400,
        message: 'Body JSON không hợp lệ',
        errors: [],
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
