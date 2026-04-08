const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Smartbin Digital Marketing API',
      version: '1.0.0',
      description:
        'Complete REST API for Digital Marketing Management System with Admin, Employee, and Client panels.',
      contact: {
        name: 'Smartbin Support',
        email: 'support@smartbin.com',
      },
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development Server',
      },
      {
        url: 'https://api.smartbin.com',
        description: 'Production Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT token',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string', example: '64f1a2b3c4d5e6f7a8b9c0d1' },
            name: { type: 'string', example: 'John Doe' },
            email: { type: 'string', example: 'john@example.com' },
            role: { type: 'string', enum: ['admin', 'employee', 'client'], example: 'client' },
            phone: { type: 'string', example: '+1234567890' },
            avatar: { type: 'string', example: '/uploads/avatar-123.jpg' },
            isActive: { type: 'boolean', example: true },
            clientCompany: { type: 'string', example: 'Acme Corp' },
            department: { type: 'string', example: 'SEO' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Project: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string', example: 'SEO Campaign Q1' },
            description: { type: 'string' },
            client: { $ref: '#/components/schemas/User' },
            assignedTeam: { type: 'array', items: { $ref: '#/components/schemas/User' } },
            status: { type: 'string', enum: ['active', 'completed', 'on_hold', 'cancelled'] },
            startDate: { type: 'string', format: 'date-time' },
            endDate: { type: 'string', format: 'date-time' },
            budget: { type: 'number', example: 5000 },
            currency: { type: 'string', example: 'USD' },
            tags: { type: 'array', items: { type: 'string', enum: ['seo', 'social_media', 'ppc', 'content'] } },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Task: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string', example: 'On-page SEO audit' },
            description: { type: 'string' },
            project: { type: 'string', example: '64f1a2b3c4d5e6f7a8b9c0d1' },
            assignedTo: { $ref: '#/components/schemas/User' },
            status: { type: 'string', enum: ['pending', 'in_progress', 'completed', 'cancelled'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
            category: { type: 'string', enum: ['seo_onpage', 'seo_offpage', 'seo_technical', 'social_media', 'google_ads', 'meta_ads', 'content', 'design', 'reporting', 'other'] },
            dueDate: { type: 'string', format: 'date-time' },
            estimatedHours: { type: 'number' },
            actualHours: { type: 'number' },
          },
        },
        WorkReport: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string', example: 'Weekly SEO Report' },
            description: { type: 'string' },
            project: { type: 'string' },
            task: { type: 'string' },
            submittedBy: { $ref: '#/components/schemas/User' },
            reportType: { type: 'string', enum: ['daily', 'weekly'] },
            status: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
            reviewNote: { type: 'string' },
            workDate: { type: 'string', format: 'date-time' },
            timeSpent: { type: 'number', example: 4 },
          },
        },
        Ticket: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string', example: 'Report download not working' },
            description: { type: 'string' },
            raisedBy: { $ref: '#/components/schemas/User' },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
            status: { type: 'string', enum: ['open', 'in_progress', 'resolved', 'closed'] },
            assignedTo: { $ref: '#/components/schemas/User' },
          },
        },
        Campaign: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string', example: 'Google Search Q1' },
            project: { type: 'string' },
            platform: { type: 'string', enum: ['google_ads', 'meta_ads', 'instagram', 'twitter', 'linkedin', 'youtube'] },
            type: { type: 'string', enum: ['search', 'display', 'social', 'video', 'shopping'] },
            status: { type: 'string', enum: ['active', 'paused', 'completed', 'draft'] },
            budget: { type: 'number' },
            spent: { type: 'number' },
            impressions: { type: 'number' },
            clicks: { type: 'number' },
            conversions: { type: 'number' },
            ctr: { type: 'number', description: 'Click-through rate (virtual)' },
            cpc: { type: 'number', description: 'Cost per click (virtual)' },
          },
        },
        Keyword: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            keyword: { type: 'string', example: 'digital marketing agency' },
            project: { type: 'string' },
            currentRank: { type: 'number', example: 5 },
            previousRank: { type: 'number', example: 8 },
            targetRank: { type: 'number', example: 1 },
            searchVolume: { type: 'number', example: 1200 },
            difficulty: { type: 'string', enum: ['easy', 'medium', 'hard', 'very_hard'] },
            type: { type: 'string', enum: ['short_tail', 'long_tail'] },
            status: { type: 'string', enum: ['tracking', 'improved', 'declined', 'stable'] },
          },
        },
        PerformanceReport: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            project: { type: 'string' },
            client: { $ref: '#/components/schemas/User' },
            reportType: { type: 'string', enum: ['weekly', 'monthly'] },
            period: {
              type: 'object',
              properties: {
                startDate: { type: 'string', format: 'date-time' },
                endDate: { type: 'string', format: 'date-time' },
              },
            },
            metrics: {
              type: 'object',
              properties: {
                traffic: {
                  type: 'object',
                  properties: {
                    organic: { type: 'number' },
                    paid: { type: 'number' },
                    social: { type: 'number' },
                    direct: { type: 'number' },
                  },
                },
                leads: { type: 'number' },
                conversions: { type: 'number' },
                revenue: { type: 'number' },
                keywordsImproved: { type: 'number' },
                keywordsDeclined: { type: 'number' },
              },
            },
          },
        },
        Notification: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            recipient: { type: 'string' },
            sender: { $ref: '#/components/schemas/User' },
            type: { type: 'string', enum: ['task_assigned', 'report_submitted', 'report_approved', 'report_rejected', 'ticket_raised', 'ticket_updated', 'project_updated'] },
            message: { type: 'string' },
            isRead: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error description' },
          },
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'array', items: { type: 'object' } },
            pagination: {
              type: 'object',
              properties: {
                total: { type: 'number' },
                page: { type: 'number' },
                limit: { type: 'number' },
                pages: { type: 'number' },
              },
            },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
