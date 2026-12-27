# Frontend

## 1. Framework de Estilos Escolhido: SCSS
Optamos pelo **SCSS** para o projeto. 
**Justificativa:** A escolha do SCSS foi a melhor opção pois permite construir com fidelidade exata o que foi desenhado no Figma. Ele possibilita o uso de variáveis globais que facilitam o desenvolvimento da interface. Diferente de outras opções que engessam o layout ou poluem o HTML, o SCSS nos dá a liberdade total para criar o design e aplicar a metodologia BEM exigida no projeto sem limitações.

## 2. Arquitetura de Pastas
A estrutura do projeto segue uma divisão modular por responsabilidade:
* **/core:** Singleton services, interfaces estritas do domínio, enums, guards e arquivos de mocks isolados. (Zero dependência de features).
* **/shared:** Pipes, diretivas e componentes puramente visuais e reutilizáveis em toda a aplicação.
* **/features:** Módulos autônomos de negócio. Separados por contexto de roteamento (`/hotel` e `/cards`).
* **/layout:** Componentes de estrutura global da página, como a `NavbarComponent`.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.0.8.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
