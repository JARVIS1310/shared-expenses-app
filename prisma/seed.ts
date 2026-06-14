import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding the database...')

  // Create Users
  const aisha = await prisma.user.upsert({
    where: { email: 'aisha@example.com' },
    update: {},
    create: { name: 'Aisha', email: 'aisha@example.com' },
  })
  
  const rohan = await prisma.user.upsert({
    where: { email: 'rohan@example.com' },
    update: {},
    create: { name: 'Rohan', email: 'rohan@example.com' },
  })

  const priya = await prisma.user.upsert({
    where: { email: 'priya@example.com' },
    update: {},
    create: { name: 'Priya', email: 'priya@example.com' },
  })

  const meera = await prisma.user.upsert({
    where: { email: 'meera@example.com' },
    update: {},
    create: { name: 'Meera', email: 'meera@example.com' },
  })

  const sam = await prisma.user.upsert({
    where: { email: 'sam@example.com' },
    update: {},
    create: { name: 'Sam', email: 'sam@example.com' },
  })

  // Create Group
  const group = await prisma.group.create({
    data: {
      name: 'Flatmates',
    },
  })

  // Add Members with their timelines
  const baseJoinDate = new Date('2024-02-01T00:00:00.000Z')
  
  await prisma.groupMember.createMany({
    data: [
      { userId: aisha.id, groupId: group.id, joinedAt: baseJoinDate },
      { userId: rohan.id, groupId: group.id, joinedAt: baseJoinDate },
      { userId: priya.id, groupId: group.id, joinedAt: baseJoinDate },
      { 
        userId: meera.id, 
        groupId: group.id, 
        joinedAt: baseJoinDate,
        leftAt: new Date('2024-03-31T23:59:59.000Z') // Meera moved out end of March
      },
      { 
        userId: sam.id, 
        groupId: group.id, 
        joinedAt: new Date('2024-04-15T00:00:00.000Z') // Sam moved in mid-April
      },
    ]
  })

  console.log('Seeding completed successfully.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
