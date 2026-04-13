import { Router } from 'express'
import { authenticateToken, authorizeRoles } from '../middleware/auth.js'

const router = Router()

router.get('/dashboard', authenticateToken, (req, res) => {
  res.json({
    message: 'Protected route active',
    user: req.user,
  })
})

router.get(
  '/admin',
  authenticateToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  (req, res) => {
    res.json({
      message: 'Role-based access granted',
      role: req.user.role,
    })
  },
)

export default router
