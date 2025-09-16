import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clean existing data
  await prisma.card.deleteMany();
  await prisma.column.deleteMany();
  await prisma.board.deleteMany();
  await prisma.user.deleteMany();

  // Create users
  const adminPassword = await bcrypt.hash('demo', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@demo.com',
      name: 'Admin User',
      passwordHash: adminPassword,
      avatarColor: '#4F46E5'
    }
  });

  const alicePassword = await bcrypt.hash('demo', 10);
  const alice = await prisma.user.create({
    data: {
      email: 'alice@demo.com',
      name: 'Alice Johnson',
      passwordHash: alicePassword,
      avatarColor: '#10B981'
    }
  });

  const bobPassword = await bcrypt.hash('demo', 10);
  const bob = await prisma.user.create({
    data: {
      email: 'bob@demo.com',
      name: 'Bob Smith',
      passwordHash: bobPassword,
      avatarColor: '#F59E0B'
    }
  });

  console.log('✅ Created users');

  // Create board
  const board = await prisma.board.create({
    data: {
      name: 'Project Dashboard'
    }
  });

  console.log('✅ Created board');

  // Create columns
  const todoColumn = await prisma.column.create({
    data: {
      boardId: board.id,
      title: 'To Do',
      position: 0
    }
  });

  const inProgressColumn = await prisma.column.create({
    data: {
      boardId: board.id,
      title: 'In Progress',
      position: 1
    }
  });

  const inReviewColumn = await prisma.column.create({
    data: {
      boardId: board.id,
      title: 'In Review',
      position: 2
    }
  });

  const doneColumn = await prisma.column.create({
    data: {
      boardId: board.id,
      title: 'Done',
      position: 3
    }
  });

  console.log('✅ Created columns');

  // Create cards
  await prisma.card.createMany({
    data: [
      // To Do cards
      {
        columnId: todoColumn.id,
        title: 'Setup authentication system',
        description: 'Implement JWT-based authentication with refresh tokens',
        priority: 'high',
        assigneeId: alice.id,
        position: 0
      },
      {
        columnId: todoColumn.id,
        title: 'Design database schema',
        description: 'Create ERD and define relationships between entities',
        priority: 'medium',
        assigneeId: bob.id,
        position: 1
      },
      {
        columnId: todoColumn.id,
        title: 'Write API documentation',
        description: 'Document all REST endpoints with examples',
        priority: 'low',
        assigneeId: null,
        position: 2
      },

      // In Progress cards
      {
        columnId: inProgressColumn.id,
        title: 'Implement user dashboard',
        description: 'Create responsive dashboard with charts and metrics',
        priority: 'high',
        assigneeId: alice.id,
        position: 0
      },
      {
        columnId: inProgressColumn.id,
        title: 'Add search functionality',
        description: 'Implement full-text search across cards',
        priority: 'medium',
        assigneeId: bob.id,
        position: 1
      },

      // In Review cards
      {
        columnId: inReviewColumn.id,
        title: 'Fix responsive design issues',
        description: 'Ensure mobile compatibility across all components',
        priority: 'urgent',
        assigneeId: alice.id,
        position: 0
      },
      {
        columnId: inReviewColumn.id,
        title: 'Optimize database queries',
        description: 'Add indexes and improve query performance',
        priority: 'high',
        assigneeId: bob.id,
        position: 1
      },

      // Done cards
      {
        columnId: doneColumn.id,
        title: 'Setup project structure',
        description: 'Initialize React and Node.js projects',
        priority: 'low',
        assigneeId: admin.id,
        position: 0
      },
      {
        columnId: doneColumn.id,
        title: 'Configure CI/CD pipeline',
        description: 'Setup GitHub Actions for automated testing',
        priority: 'medium',
        assigneeId: alice.id,
        position: 1
      }
    ]
  });

  console.log('✅ Created cards');
  console.log('🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });