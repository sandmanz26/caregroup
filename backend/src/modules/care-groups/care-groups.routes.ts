import type { FastifyInstance } from 'fastify'
import { authenticate, requireRoles } from '../../plugins/auth.js'
import { careGroupsController } from './care-groups.controller.js'

export async function careGroupsRoutes(app: FastifyInstance): Promise<void> {
  const superAdmin = { preHandler: requireRoles('super_admin') }
  const manager = { preHandler: requireRoles('admin', 'super_admin') }
  const staff = { preHandler: requireRoles('admin', 'coach', 'super_admin') }

  // Static paths first (directory, statistics) then the :id routes.
  app.get('/care-groups/directory', { preHandler: authenticate }, careGroupsController.directory)
  app.get('/care-groups/statistics', staff, careGroupsController.statistics)

  app.get('/care-groups', { preHandler: authenticate }, careGroupsController.list)
  app.post('/care-groups', superAdmin, careGroupsController.create)
  app.get('/care-groups/:id', { preHandler: authenticate }, careGroupsController.detail)
  app.patch('/care-groups/:id', superAdmin, careGroupsController.update)

  app.put('/care-groups/:id/description', manager, careGroupsController.setDescription)
  app.put('/care-groups/:id/jobdesk', manager, careGroupsController.setJobdesk)
  app.patch('/care-groups/:id/leader', superAdmin, careGroupsController.assignLeader)
  app.patch('/care-groups/:id/coach', superAdmin, careGroupsController.assignCoach)

  app.post('/care-groups/:id/members', manager, careGroupsController.addMember)
  app.patch('/care-groups/:id/members/:memberId', manager, careGroupsController.updateMember)
  app.post('/care-groups/:id/members/:memberId/promote', manager, careGroupsController.promoteMember)
  app.post('/care-groups/:id/members/:memberId/move', superAdmin, careGroupsController.moveMember)

  app.post('/care-groups/:id/meetings', manager, careGroupsController.addMeeting)
  app.patch('/care-groups/:id/meetings/:meetingId', manager, careGroupsController.updateMeeting)
  app.patch(
    '/care-groups/:id/meetings/:meetingId/attendance/:memberId',
    manager,
    careGroupsController.updateAttendance,
  )
  app.post('/care-groups/:id/activity-photos', manager, careGroupsController.addActivityPhoto)
}
