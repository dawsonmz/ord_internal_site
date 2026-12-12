import { type RequiredSkillStage } from '@ord/shared';
import { error } from '@sveltejs/kit';
import { type FieldUpdate, getCollectionGroupDocuments, getDocument, getDocuments, patchDocument } from '$lib/server/firestore';
import { getSanityClient } from '$lib/server/sanity';
import { getUser } from '$lib/server/users';

export type ProgressState = 'Not started' | 'In progress' | 'Completed';

export interface RequiredSkill {
  stage: RequiredSkillStage,
  title: string,
  slug: string,
  importance: string,
  key_points: string[],
  module: {
    title: string,
    text: [],
    main_tag: {
      name: string,
      slug: string,
    },
  } | null,
}

export interface RequiredSkillProgress {
  user_id: string,
  skill_slug: string,
  progress: ProgressState,
  feedback: RequiredSkillFeedback[],
}

export interface RequiredSkillFeedback {
  timestamp: string,
  author_name: string,
  previous_progress?: ProgressState,
  progress?: ProgressState,
  text?: string,
}

export async function loadRequiredSkills(): Promise<RequiredSkill[]> {
  const requiredSkills = await getSanityClient().fetch(
      `*[_type == "required_skill"] | order(orderRank asc) {
        stage,
        title,
        "slug": slug.current,
        importance,
        key_points,
        "module": module-> {
          title,
          "text": select(count(detailed_text) > 0 => detailed_text, short_text),
          "main_tag": main_tag-> {
            name,
            "slug": slug.current,
          },
        },
      }`
  );

  return requiredSkills;
}

export async function loadRequiredSkillProgress(userId: string): Promise<Record<string, RequiredSkillProgress>> {
  const skillProgressDocuments = await getDocuments([{ collection: 'user', document_id: userId }], 'skill');
  return Object.fromEntries(
      skillProgressDocuments.map(
          document => {
            const slug = document.name.split('/').at(-1);
            const feedback = document.fields.feedback?.arrayValue?.values ?? [];
            return [
              slug,
              {
                user_id: userId,
                skill_slug: slug,
                progress: document.fields.progress?.stringValue ?? 'Not started',
                feedback: feedback.map(
                    (feedback: any) => ({
                      timestamp: feedback.mapValue.fields.timestamp.stringValue,
                      author_name: feedback.mapValue.fields.author_name.stringValue,
                      previous_progress: feedback.mapValue.fields.previous_progress?.stringValue,
                      progress: feedback.mapValue.fields.progress?.stringValue,
                      text: feedback.mapValue.fields.text?.stringValue,
                    })
                ),
              },
            ];
          }
      )
  );
}

export async function loadRequiredSkillProgressForAll(userIds: string[]): Promise<Map<string, Record<string, ProgressState>>> {
  const documentsByUser = Map.groupBy(
      await getCollectionGroupDocuments('skill'),
      (doc: any) => doc.name.split('/').at(-3) as string,
  );

  const result = new Map<string, Record<string, ProgressState>>();
  userIds.forEach(
      userId => {
        // All users should be mapped, even if there aren't any documents present (i.e. new user).
        const skillDocuments = documentsByUser.get(userId) ?? [];
        result.set(
            userId,
            Object.fromEntries(
                skillDocuments.map(
                    document => [
                        document.name.split('/').at(-1),
                        document.fields.progress?.stringValue ?? 'Not started',
                    ]
                )
            ),
        );
      }
  );

  return result;
}

export async function updateRequiredSkillProgress(
    actorId: string,
    userId: string,
    skillSlug: string,
    progress: string | undefined,
    feedback: string | undefined,
    cache: KVNamespace,
) {
  const [ user, requiredSkills ] = await Promise.all(
      [
        getUser(userId, cache),
        loadRequiredSkills(),
      ]
  );

  // Verify that the user whose progress is being updated is a beginner or graduated beginner.
  if (!user.roles.includes('beginner') && !user.roles.includes('graduated_beginner')) {
    error(400, `User ${userId} is not a beginner or graduated beginner`);
  }

  // Verify that progress is a valid value. Undefined is valid if it hasn't been updated.
  if (progress && !['Not started', 'In progress', 'Completed'].includes(progress)) {
    error(400, `Invalid progress provided: ${progress}`);
  }

  // Verify that skill slug is a valid skill.
  if (!requiredSkills.map(skill => skill.slug).includes(skillSlug)) {
    error(400, `Invalid skill slug: ${skillSlug}`);
  }

  if (feedback && feedback.length > 3000) {
    error(400, `Feedback text too long`);
  }

  const skillPath = [
    { collection: 'user', document_id: userId },
    { collection: 'skill', document_id: skillSlug },
  ];
  const [ actor, existingDocument ] = await Promise.all(
      [
        getUser(actorId, cache),
        getDocument(skillPath),
      ]
  );

  const previousProgress = existingDocument?.fields.progress?.stringValue ?? 'Not started';
  const progressChanged = !!progress && progress != previousProgress;
  if (!progressChanged && !feedback) {
    return;
  }

  const fieldUpdates: FieldUpdate[] = [];
  const entryFields: Record<string, any> = {
    timestamp: { stringValue: new Date().toISOString() },
    author_name: { stringValue: actor.name },
  };

  if (progressChanged) {
    fieldUpdates.push(
        {
          field: 'progress',
          value: { stringValue: progress },
        }
    );
    entryFields.previous_progress = { stringValue: previousProgress };
    entryFields.progress = { stringValue: progress };
  }

  if (feedback) {
    entryFields.text = { stringValue: feedback };
  }

  const feedbackArray = [
    ...(existingDocument?.fields.feedback?.arrayValue?.values ?? []),
    { mapValue: { fields: entryFields } },
  ];
  fieldUpdates.push(
      {
        field: 'feedback',
        value: { arrayValue: { values: feedbackArray } },
      }
  );

  await patchDocument(skillPath, fieldUpdates);
}
