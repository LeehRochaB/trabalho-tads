const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  const users = await prisma.user.findMany();
  res.json({ users, total: users.length });
});

router.post('/', async (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'name e email obrigatórios' });
  }
  try {
    const user = await prisma.user.create({ data: { name, email } });
    res.status(201).json(user);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'E-mail já cadastrado' });
    }
    res.status(500).json({ error: err.message });
  }
});
router.delete('/:userId', async (req, res) => {
  const { userId } = req.params;
  const reason = req.body?.reason || 'Desativado';

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { status: 'INACTIVE', deactivatedAt: new Date() }
    });

    const { publishUserDeactivated } = require('../services/rabbitmqService');
    await publishUserDeactivated(userId, reason);

    res.json({ ...user, roles: user.roles });
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;