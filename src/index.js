require('dotenv').config();
const express = require('express');
const logger = require('./lib/logger');

const app = express();
app.use(express.json());
const usersRouter = require('./routes/users');
app.use('/users', usersRouter);
app.use('/api/users', usersRouter);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'users' }));

app.use((err, req, res, next) => {

  logger.error({ message: err.message, stack: err.stack });
  res.status(err.status || 500).json({ error: err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  logger.info({ message: `Users service rodando na porta ${PORT}` });
});