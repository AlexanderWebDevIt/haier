import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';

describe('AppController', () => {
  let controller: AppController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();

    controller = module.get<AppController>(AppController);
  });

  it('should return API info', () => {
    const info = controller.getInfo();
    expect(info.name).toBe('Haier API');
    expect(info.version).toBe('0.1.0');
  });
});
