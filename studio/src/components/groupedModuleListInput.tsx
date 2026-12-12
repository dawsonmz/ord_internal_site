import { useCallback, useEffect, useState } from 'react';
import { set, unset, useClient, useFormValue } from 'sanity';
import { Select, Stack } from '@sanity/ui';
import { uuid } from '@sanity/uuid';

export function TrainingPlanModuleListInput(props: any) {
  const trainingType = useFormValue([ 'type' ]) as string;
  return GroupedModuleListInput(props, trainingType, true);
}

export function RequiredSkillModuleListInput(props: any) {
  return GroupedModuleListInput(props, 'beginners', false);
}

function GroupedModuleListInput(props: any, moduleType: string | undefined, isArrayItem: boolean) {
  const [ moduleTags, setModuleTags ] = useState([]);
  const sanityClient = useClient({ apiVersion: '2025-04-15' }).withConfig({ perspective: 'published' });

  const { onChange, value } = props;
  const handleChange = useCallback(
      (event: any) => {
        const moduleId = event.currentTarget.value;
        if (!moduleId) {
          onChange(unset());
          return;
        }
        const reference = { _ref: moduleId, _type: 'reference' };
        onChange(set(isArrayItem ? { _key: uuid(), ...reference } : reference));
      },
      [onChange, isArrayItem],
  );

  useEffect(
      () => {
        async function fetchModuleTags() {
          const tags = await sanityClient.fetch(
              `*[_type == "module_tag" && module_type == $module_type] | order(orderRank asc) {
                name,
                "modules": *[_type == "module" && main_tag._ref == ^._id] | order(orderRank asc) {
                  _id,
                  title,
                  minutes,
                },
              }`,
              { module_type: moduleType },
          );
          setModuleTags(tags);
        }
        if (moduleType && !moduleTags.length) {
          fetchModuleTags();
        } else if (!moduleType) {
          setModuleTags([]);
        }
      },
      [moduleType],
  );

  return <Stack>
      <Select fontSize={1} padding={3} space={3} onChange={handleChange} value={isArrayItem ? '' : value?._ref ?? ''}>
        <option value="">
          { moduleType ? '-- Select a module --' : '-- Fill in type field first --' }
        </option>
        {moduleTags.filter((moduleTag: any) => moduleTag.modules && moduleTag.modules.length)
            .map(
                (moduleTag: any) =>
                    <optgroup label={moduleTag.name}>
                      {moduleTag.modules.map(
                          (module: any) =>
                              <option value={module._id}>
                                {module.title} - {module.minutes} min
                              </option>
                      )}
                    </optgroup>
            )}
      </Select>
  </Stack>
}
