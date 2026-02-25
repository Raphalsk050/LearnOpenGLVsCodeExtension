# OpenGL Learn

Aprenda OpenGL do zero, passo a passo, direto no VS Code.

Cada lição foca em um conceito, explica a teoria, mostra código guiado com anotações por linha, e valida automaticamente se você implementou certo.

## O que tem

- **11 módulos, 20+ lições** — do setup até cubemaps e instanced rendering
- **Explicações detalhadas** — cada conceito com teoria, código e analogias
- **Validação automatizada** — compila e testa seu código com um clique
- **Feedback inteligente** — erros de compilação mapeados para o conceito relevante
- **Progresso salvo** — fecha e volta quando quiser
- **Detecção de ambiente** — verifica se compilador, CMake e GLFW estão instalados

## Módulos

| # | Módulo | Conteúdo |
|---|---|---|
| 0 | Introdução | O que é OpenGL, pipeline gráfico |
| 1 | Setup | Ambiente, janela GLFW, event loop |
| 2 | Pipeline Gráfico | VBO, VAO, shaders GLSL |
| 3 | Desenhando Formas | Triângulo, EBO, cores por vértice |
| 4 | Transformações | Matrizes 4×4, MVP |
| 5 | Texturas | UV mapping, mipmaps, filtros |
| 6 | Câmera e Iluminação | Câmera FPS, Phong lighting |
| 7 | Iluminação Avançada | Point, directional, spot lights |
| 8 | Técnicas Intermediárias | Depth test, face culling, blending |
| 9 | Framebuffers | Render-to-texture, pós-processamento |
| 10 | Renderização Avançada | Cubemaps, skybox, instancing |

## Pré-requisitos

- Noção básica de C
- GCC, Clang ou MSVC instalado
- CMake 3.10+
- GLFW 3.3+

A extensão verifica tudo isso pra você com o comando `OpenGL Learn: Check Environment`.

## Como usar

1. Instale a extensão
2. Clique no ícone **OpenGL Learn** na barra lateral
3. Siga as lições na ordem — cada uma desbloqueia a próxima
4. Copie o código guiado, implemente no seu projeto
5. Clique **Validar** pra conferir

## Comandos

| Comando | O que faz |
|---|---|
| `OpenGL Learn: Start Lesson` | Abre uma lição |
| `OpenGL Learn: Validate Current Step` | Valida o código atual |
| `OpenGL Learn: Check Environment` | Verifica compilador, CMake, etc. |
| `OpenGL Learn: Next Lesson` | Avança pra próxima lição |
| `OpenGL Learn: Reset Progress` | Zera o progresso |

## Configurações

| Setting | Descrição |
|---|---|
| `openglLearn.compilerPath` | Caminho do compilador (auto-detecta se vazio) |
| `openglLearn.cmakePath` | Caminho do CMake (auto-detecta se vazio) |
| `openglLearn.projectDir` | Pasta do projeto (usa workspace root se vazio) |

## Licença

MIT
