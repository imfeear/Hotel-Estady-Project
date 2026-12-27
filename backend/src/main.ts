import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

const fieldLabels: Record<string, string> = {
  name: 'nome',
  email: 'e-mail',
  password: 'senha',
  description: 'descrição',
  city: 'cidade',
  country: 'país',
  imageUrl: 'URL da imagem',
  price: 'preço',
  rating: 'avaliação',
  dateRange: 'período disponível',
  badge: 'selo',
  cancellationPolicy: 'política de cancelamento',
  reason: 'motivo',
  rooms: 'quartos',
  roomIds: 'quartos',
  hotelId: 'hotel',
  checkIn: 'data de entrada',
  checkOut: 'data de saída',
  adultsCount: 'quantidade de adultos',
  childrenUnder5Count: 'quantidade de crianças menores de 5 anos',
};

function validationMessages(errors: ValidationError[]): string[] {
  return errors.flatMap((error) => {
    if (error.children?.length) {
      return validationMessages(error.children);
    }

    const field = fieldLabels[error.property] ?? error.property;
    const constraints = Object.keys(error.constraints ?? {});

    return constraints.map((constraint) => {
      if (constraint === 'isNotEmpty') return `O campo ${field} é obrigatório.`;
      if (constraint === 'isEmail') return 'Informe um e-mail válido.';
      if (constraint === 'minLength') return `O campo ${field} não atingiu o tamanho mínimo.`;
      if (constraint === 'min') return `O campo ${field} está abaixo do valor mínimo.`;
      if (constraint === 'arrayMinSize') return `Selecione pelo menos um item em ${field}.`;
      if (constraint === 'arrayUnique') return `O campo ${field} contém itens repetidos.`;
      if (constraint === 'isMongoId') return `O identificador de ${field} é inválido.`;
      if (constraint === 'isDateString') return `O campo ${field} deve conter uma data válida.`;
      if (constraint === 'whitelistValidation') return `O campo ${field} não é permitido.`;
      return `O campo ${field} possui um valor inválido.`;
    });
  });
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) => new BadRequestException(validationMessages(errors)),
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('JALA Hotéis API')
    .setDescription('API REST do projeto Capstone de Programação 5')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, swaggerDocument);
  SwaggerModule.setup('docs', app, swaggerDocument);

  await app.listen(process.env.PORT ?? 3000);
}

void bootstrap();
