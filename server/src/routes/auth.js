import bcrypt from 'bcryptjs'
import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/db.js'
import { authenticateToken } from '../middleware/auth.js'

const router = Router()
const validRoles = ['ADMIN', 'MANAGER', 'SALES', 'CLIENT']

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' },
  )
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body

  if (!name || !email || !password) {
    return res.status(400).json({
      message: 'name, email, and password are required',
    })
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: 'Password must be at least 6 characters long',
    })
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const requestedRole = role ? String(role).trim().toUpperCase() : 'CLIENT'

  if (!validRoles.includes(requestedRole)) {
    return res.status(400).json({
      message: `Role must be one of: ${validRoles.join(', ')}`,
    })
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  })

  if (existingUser) {
    return res.status(409).json({
      message: 'A user with this email already exists',
    })
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: {
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      role: requestedRole,
    },
  })

  const token = signToken(user)

  return res.status(201).json({
    message: 'User registered successfully',
    token,
    user: sanitizeUser(user),
  })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({
      message: 'email and password are required',
    })
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  })

  if (!user) {
    return res.status(401).json({
      message: 'Invalid email or password',
    })
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash)

  if (!isPasswordValid) {
    return res.status(401).json({
      message: 'Invalid email or password',
    })
  }

  const token = signToken(user)

  return res.json({
    message: 'Login successful',
    token,
    user: sanitizeUser(user),
  })
})

router.get('/me', authenticateToken, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.sub },
  })

  if (!user) {
    return res.status(404).json({
      message: 'User not found',
    })
  }

  return res.json({
    user: sanitizeUser(user),
  })
})

export default router
