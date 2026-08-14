# 🃏 Sobrevivência

O jogo de cartas online onde só o último time sobrevive! Use estratégias, ataque seus inimigos e seja o último a permanecer de pé.

## 🎮 Como Jogar

1. **Crie uma sala** ou entre com um código
2. **Forme times** com 2-8 jogadores cada
3. **Rode o dado D20** para comprar cartas
4. **Use cartas** para atacar, defender ou usar habilidades
5. **Último time vivo vence!**

## 📋 Regras

- Distribua **1 carta** para cada jogador no início
- Rode o dado D20 a cada rodada:
  - **1, 5, 10** = Compre 1 carta
  - **15, 20** = Compre 2 cartas
  - Outros valores = Nenhuma carta
- Cada carta tem habilidades únicas
- O jogo termina quando sobra apenas um time

## 🃏 Cartas

| Carta | Qtd | Habilidade |
|-------|-----|------------|
| 🧙‍♀️ Bruxa | 5 | Salvar ou matar qualquer jogador |
| 🐺 Lobisomem | 8 | Atacar jogadores adjacentes |
| 👵 Velha Rabugenta | 6 | Bloquear jogador por 1 rodada |
| ⚔️ Vingador | 6 | Matar junto com você se morrer |
| 🔮 Vidente | 5 | Ver carta de outro jogador |
| 🕳️ Poço | 4 | Descartar cartas de todos |
| ⚕️ Médico | 5 | Salvar jogador eliminado |
| 🪞 Espelho | 5 | Reverter ataque sofrido |
| 🏹 Arqueiro | 5 | Atacar qualquer jogador |
| 😈 Menino Travesso | 8 | Trocar cartas entre jogadores |
| 💀 Necromante | 5 | Ressuscitar jogador como aliado |
| 🎠 Carruagem | 4 | Avançar casas no tabuleiro |

## 🛠️ Tecnologias

- **Frontend:** Next.js 16 + React 19 + TypeScript
- **Styling:** Tailwind CSS 4
- **Animações:** Framer Motion
- **Backend:** Supabase (PostgreSQL + Auth + Realtime)
- **Deploy:** Vercel

## 🚀 Como Rodar

```bash
# Instalar dependências
npm install

# Criar arquivo de variáveis de ambiente
cp .env.example .env.local
# Edite .env.local com suas credenciais do Supabase

# Rodar em desenvolvimento
npm run dev
```

## 📦 Configuração do Supabase

1. Crie uma conta em [supabase.com](https://supabase.com)
2. Crie um novo projeto
3. Execute o SQL do arquivo `supabase/schema.sql` no SQL Editor
4. Copie a URL e a anon key para o `.env.local`

## 📁 Estrutura do Projeto

```
sobreviventes/
├── src/
│   ├── app/              # Páginas Next.js
│   ├── components/       # Componentes React
│   ├── hooks/            # Hooks customizados
│   └── lib/              # Utilitários e lógica
├── supabase/             # Schema do banco
└── public/               # Assets públicos
```

## 📄 Licença

MIT
