import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  console.log('🧹 Clearing existing data...');
  await prisma.cardLabel.deleteMany();
  await prisma.card.deleteMany();
  await prisma.label.deleteMany();
  await prisma.column.deleteMany();
  await prisma.board.deleteMany();
  await prisma.user.deleteMany();

  console.log('👥 Creating demo users...');
  const passwordHash = await bcrypt.hash('demo', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@demo.com',
      name: 'Admin User',
      passwordHash,
      avatarColor: '#6366F1'
    }
  });
  console.log('✅ Created admin user:', admin.email);

  const alice = await prisma.user.create({
    data: {
      email: 'alice@demo.com',
      name: 'Alice Johnson',
      passwordHash,
      avatarColor: '#8B5CF6'
    }
  });
  console.log('✅ Created user:', alice.email);

  const bob = await prisma.user.create({
    data: {
      email: 'bob@demo.com',
      name: 'Bob Smith',
      passwordHash,
      avatarColor: '#10B981'
    }
  });
  console.log('✅ Created user:', bob.email);

  console.log('📋 Creating board...');
  const board = await prisma.board.create({
    data: {
      name: 'Project Alpha',
      columns: {
        create: [
          { title: 'To Do', position: 0 },
          { title: 'In Progress', position: 1 },
          { title: 'In Review', position: 2 },
          { title: 'Done', position: 3 }
        ]
      }
    },
    include: {
      columns: true
    }
  });
  console.log('✅ Created board:', board.name);

  console.log('📊 Created', board.columns.length, 'columns');
  const [todoCol, inProgressCol, reviewCol, doneCol] = board.columns;

  console.log('🏷️ Creating labels...');
  const labels = await Promise.all([
    prisma.label.create({
      data: {
        boardId: board.id,
        name: 'Bug',
        color: '#ef4444'
      }
    }),
    prisma.label.create({
      data: {
        boardId: board.id,
        name: 'Feature',
        color: '#10b981'
      }
    }),
    prisma.label.create({
      data: {
        boardId: board.id,
        name: 'Enhancement',
        color: '#3b82f6'
      }
    }),
    prisma.label.create({
      data: {
        boardId: board.id,
        name: 'Documentation',
        color: '#6366f1'
      }
    }),
    prisma.label.create({
      data: {
        boardId: board.id,
        name: 'Testing',
        color: '#f59e0b'
      }
    }),
    prisma.label.create({
      data: {
        boardId: board.id,
        name: 'Urgent',
        color: '#dc2626'
      }
    })
  ]);
  console.log('✅ Created', labels.length, 'labels');

  console.log('🎯 Creating sample cards...');
  await prisma.card.createMany({
    data: [
      {
        columnId: todoCol.id,
        title: 'Set up CI/CD pipeline',
        description: 'Configure GitHub Actions for automated testing and deployment',
        priority: 'high',
        assigneeId: admin.id,
        position: 0
      },
      {
        columnId: todoCol.id,
        title: 'Design user dashboard',
        description: 'Create mockups and wireframes for the main dashboard',
        priority: 'medium',
        assigneeId: alice.id,
        position: 1
      },
      {
        columnId: todoCol.id,
        title: 'Add email notifications',
        description: 'Implement email service for user notifications',
        priority: 'low',
        assigneeId: null,
        position: 2
      },
      {
        columnId: todoCol.id,
        title: 'Security audit',
        description: 'Review authentication and authorization implementation',
        priority: 'urgent',
        assigneeId: admin.id,
        position: 3
      },
      {
        columnId: inProgressCol.id,
        title: 'Implement search functionality',
        description: 'Add full-text search for cards and boards',
        priority: 'high',
        assigneeId: bob.id,
        position: 0
      },
      {
        columnId: inProgressCol.id,
        title: 'Mobile responsive design',
        description: 'Ensure all components work on mobile devices',
        priority: 'medium',
        assigneeId: alice.id,
        position: 1
      },
      {
        columnId: inProgressCol.id,
        title: 'Database optimization',
        description: 'Add indexes and optimize slow queries',
        priority: 'medium',
        assigneeId: admin.id,
        position: 2
      },
      {
        columnId: reviewCol.id,
        title: 'User authentication',
        description: 'JWT-based authentication system',
        priority: 'urgent',
        assigneeId: admin.id,
        position: 0
      },
      {
        columnId: reviewCol.id,
        title: 'API documentation',
        description: 'Document all REST endpoints with examples',
        priority: 'medium',
        assigneeId: bob.id,
        position: 1
      },
      {
        columnId: reviewCol.id,
        title: 'Unit test coverage',
        description: 'Achieve 80% test coverage for core modules',
        priority: 'high',
        assigneeId: alice.id,
        position: 2
      },
      {
        columnId: doneCol.id,
        title: 'Project setup',
        description: 'Initialize repository and development environment',
        priority: 'low',
        assigneeId: admin.id,
        position: 0
      },
      {
        columnId: doneCol.id,
        title: 'Database schema design',
        description: 'Design and implement Prisma schema',
        priority: 'high',
        assigneeId: admin.id,
        position: 1
      }
    ]
  });
  console.log('✅ Created 12 sample cards');

  console.log('✨ Database seeding completed successfully!');
  console.log('\n📝 Demo accounts:');
  console.log('  - admin@demo.com (password: demo)');
  console.log('  - alice@demo.com (password: demo)');
  console.log('  - bob@demo.com (password: demo)');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });