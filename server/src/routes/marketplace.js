import { Router } from 'express'
import { prisma } from '../config/db.js'
import { resolveWorkspace } from '../utils/workspace.js'

const router = Router()

function normalizeListing(listing) {
  return {
    ...listing,
    price: Number(listing.price),
    commissionRate: Number(listing.commissionRate),
  }
}

router.get('/listings', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const listings = await prisma.$queryRawUnsafe(
    `
      SELECT
        ml.*,
        row_to_json(l) AS lead,
        row_to_json(w) AS workspace
      FROM "MarketplaceListing" ml
      JOIN "Lead" l ON l.id = ml."leadId"
      JOIN "Workspace" w ON w.id = ml."workspaceId"
      WHERE ml.status = 'ACTIVE' AND ml."workspaceId" <> $1
      ORDER BY ml."createdAt" DESC
    `,
    workspace.id,
  )

  res.json({
    listings: listings.map(normalizeListing),
  })
})

router.get('/my-listings', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const listings = await prisma.$queryRawUnsafe(
    `
      SELECT
        ml.*,
        row_to_json(l) AS lead
      FROM "MarketplaceListing" ml
      JOIN "Lead" l ON l.id = ml."leadId"
      WHERE ml."workspaceId" = $1
      ORDER BY ml."createdAt" DESC
    `,
    workspace.id,
  )

  res.json({
    listings: listings.map(normalizeListing),
  })
})

router.get('/purchases', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const purchases = await prisma.$queryRawUnsafe(
    `
      SELECT
        lp.*,
        row_to_json(l) AS lead,
        row_to_json(ml) AS listing
      FROM "LeadPurchase" lp
      JOIN "Lead" l ON l.id = lp."leadId"
      JOIN "MarketplaceListing" ml ON ml.id = lp."listingId"
      WHERE lp."buyerWorkspaceId" = $1 OR lp."sellerWorkspaceId" = $1
      ORDER BY lp."purchasedAt" DESC
    `,
    workspace.id,
  )

  res.json({
    purchases: purchases.map((purchase) => ({
      ...purchase,
      price: Number(purchase.price),
      commissionAmount: Number(purchase.commissionAmount),
    })),
  })
})

router.post('/listings', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const { leadId, title, description, price, commissionRate } = req.body
  const normalizedLeadId = Number(leadId)

  if (Number.isNaN(normalizedLeadId)) {
    return res.status(400).json({ message: 'Lead id must be a number' })
  }

  if (!title || !String(title).trim()) {
    return res.status(400).json({ message: 'Listing title is required' })
  }

  const [lead] = await prisma.$queryRawUnsafe(
    `
      SELECT * FROM "Lead"
      WHERE id = $1 AND "workspaceId" = $2
      LIMIT 1
    `,
    normalizedLeadId,
    workspace.id,
  )

  if (!lead) {
    return res.status(404).json({ message: 'Lead not found in this workspace' })
  }

  const [activeListing] = await prisma.$queryRawUnsafe(
    `
      SELECT * FROM "MarketplaceListing"
      WHERE "leadId" = $1 AND status = 'ACTIVE'
      LIMIT 1
    `,
    normalizedLeadId,
  )

  if (activeListing) {
    return res.status(400).json({ message: 'Lead is already listed for sale' })
  }

  const [listing] = await prisma.$queryRawUnsafe(
    `
      INSERT INTO "MarketplaceListing"
        ("workspaceId", "leadId", title, description, price, "commissionRate", status, "createdAt", "updatedAt")
      VALUES
        ($1, $2, $3, $4, $5, $6, 'ACTIVE', NOW(), NOW())
      RETURNING *
    `,
    workspace.id,
    normalizedLeadId,
    String(title).trim(),
    description ? String(description).trim() : null,
    Number(price || 0),
    commissionRate === undefined || commissionRate === null || commissionRate === ''
      ? 10
      : Number(commissionRate),
  )

  res.status(201).json({
    listing: normalizeListing({ ...listing, lead, workspace }),
  })
})

router.post('/purchase/:listingId', async (req, res) => {
  let workspace
  try {
    workspace = await resolveWorkspace(req)
  } catch (error) {
    return res.status(400).json({ message: error.message })
  }

  const listingId = Number(req.params.listingId)

  if (Number.isNaN(listingId)) {
    return res.status(400).json({ message: 'Listing id must be a number' })
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const [listing] = await tx.$queryRawUnsafe(
        `
          SELECT * FROM "MarketplaceListing"
          WHERE id = $1 AND status = 'ACTIVE'
          LIMIT 1
        `,
        listingId,
      )

      if (!listing) {
        throw new Error('Listing not found')
      }

      if (Number(listing.workspaceId) === workspace.id) {
        throw new Error('You cannot buy your own listing')
      }

      const commissionAmount = Number(
        ((Number(listing.price) * Number(listing.commissionRate)) / 100).toFixed(2),
      )

      const [purchase] = await tx.$queryRawUnsafe(
        `
          INSERT INTO "LeadPurchase"
            ("listingId", "leadId", "sellerWorkspaceId", "buyerWorkspaceId", price, "commissionAmount", "purchasedAt")
          VALUES
            ($1, $2, $3, $4, $5, $6, NOW())
          RETURNING *
        `,
        listing.id,
        listing.leadId,
        listing.workspaceId,
        workspace.id,
        Number(listing.price),
        commissionAmount,
      )

      const [lead] = await tx.$queryRawUnsafe(
        `
          UPDATE "Lead"
          SET "workspaceId" = $2
          WHERE id = $1
          RETURNING *
        `,
        listing.leadId,
        workspace.id,
      )

      await tx.$executeRawUnsafe(
        `
          UPDATE "MarketplaceListing"
          SET status = 'SOLD', "updatedAt" = NOW()
          WHERE id = $1
        `,
        listing.id,
      )

      return { purchase, lead, commissionAmount }
    })

    res.json({
      message: 'Lead purchased successfully',
      purchase: {
        ...result.purchase,
        price: Number(result.purchase.price),
        commissionAmount: Number(result.purchase.commissionAmount),
      },
      lead: result.lead,
      commissionAmount: result.commissionAmount,
    })
  } catch (error) {
    res.status(400).json({
      message: error?.message || 'Purchase failed',
    })
  }
})

export default router
