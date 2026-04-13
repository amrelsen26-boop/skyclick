import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env') })

const prisma = new PrismaClient()

const adminName = process.env.ADMIN_NAME || 'SkyClick Admin'
const adminEmail = (process.env.ADMIN_EMAIL || 'admin@skyclick.local').trim().toLowerCase()
const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456'

async function main() {
  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.')
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: adminEmail },
  })

  const passwordHash = await bcrypt.hash(adminPassword, 10)

  if (existingUser) {
    const user = await prisma.user.update({
      where: { email: adminEmail },
      data: {
        name: adminName,
        passwordHash,
        role: 'ADMIN',
      },
    })

    console.log(`Updated admin user: ${user.email}`)
    return
  }

  const user = await prisma.user.create({
    data: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
    },
  })

  console.log(`Created admin user: ${user.email}`)
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
