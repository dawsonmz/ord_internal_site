import type { Actions } from './$types';
import { redirect } from '@sveltejs/kit';
import { requestAccess } from '$lib/server/request_access';
import { loadRequiredSkillProgressForAll, loadRequiredSkills, updateRequiredSkillProgress } from '$lib/server/required_skills';
import { checkAccess, checkAccessAnyRequired } from '$lib/server/roles';
import { getAllUsers, usersCache } from '$lib/server/users';
import { dropUserIdPrefix } from '$lib/util/users';

export async function load({ locals, platform }) {
  const roles = checkAccessAnyRequired(locals, [ 'coach', 'beginner', 'graduated_beginner' ]);
  if (!roles.includes('coach')) {
    redirect(302, `/required-skills/${dropUserIdPrefix(locals.auth().userId)}`);
  }
  const cache = usersCache(platform);

  const users = (await getAllUsers(cache)).sort((lhs, rhs) => lhs.name.localeCompare(rhs.name));
  const activeUsers = users.filter(user => user.roles.includes('beginner') && !user.roles.includes('graduated_beginner'));
  const graduatedUsers = users.filter(user => user.roles.includes('graduated_beginner'));
  const [ requiredSkills, requiredSkillProgress ] = await Promise.all(
      [
        loadRequiredSkills(),
        loadRequiredSkillProgressForAll([ ...activeUsers, ...graduatedUsers ].map(user => user.user_id)),
      ]
  );

  return {
    users: activeUsers,
    graduated_users: graduatedUsers,
    required_skills: Map.groupBy(requiredSkills, skill => skill.stage),
    required_skill_progress: requiredSkillProgress,
  };
}

export const actions = {
  requestaccess: requestAccess,
  updateprogress: updateProgress,
} satisfies Actions;

async function updateProgress(req: WrappedRequest) {
  checkAccess(req.locals, 'coach');
  const data = await req.request.formData();

  await updateRequiredSkillProgress(
      req.locals.auth().userId,
      data.get('userId')?.toString()!,
      data.get('skill')?.toString()!,
      data.get('progress')?.toString(),
      data.get('feedback')?.toString().trim(),
      usersCache(req.platform),
  );
  return { success: true };
}
