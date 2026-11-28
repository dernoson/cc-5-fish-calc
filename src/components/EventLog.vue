<script setup lang="ts">
/**
 * The listed events of the trace in tick order, with runs of swim failures folded; follows the
 * current frame, and lets the player-controlled actions be added, changed and deleted.
 */
import { computed, nextTick, reactive, ref, watch } from 'vue'
import type { ActionChange, ActionRef, NewAction } from '../scenario/edit'
import type { PlayerCell } from '../scenario/scenario'
import {
  eventTone,
  formatEvent,
  groupRows,
  isTrap,
  type EventTone,
  type LogRow,
} from '../trace/events'
import { formatTime, parseTime } from '../trace/time'
import type { Frame, TraceEvent } from '../trace/types'

const props = withDefaults(
  defineProps<{
    frames: Frame[]
    /** Current frame index; the latest listed events at or before it are current. */
    index: number
    /** Current tick; the default tick of a new action. */
    tick?: number
  }>(),
  { tick: 0 },
)

const emit = defineEmits<{
  /** A frame index, sent when one of that frame's events is clicked. */
  select: [index: number]
  'update-action': [ref: ActionRef, change: ActionChange]
  'delete-action': [ref: ActionRef]
  'add-action': [action: NewAction]
}>()

const CELLS: readonly PlayerCell[] = ['A', 'B', 'C']

const list = ref<HTMLOListElement>()
const open = reactive(new Set<string>())

const rows = computed<LogRow[]>(() =>
  props.frames.flatMap((f, i) =>
    f.events.flatMap((event, j) => {
      const text = formatEvent(event)
      return text === null ? [] : [{ key: `${i}-${j}`, frame: i, tick: f.tick, event, text }]
    }),
  ),
)

/** The frame whose events are current: the latest listed one at or before `index`. */
const currentFrame = computed(() => {
  let current = -1
  for (const r of rows.value) if (r.frame <= props.index) current = r.frame
  return current
})

const items = computed(() => groupRows(rows.value))

const isCurrent = (r: LogRow) => r.frame === currentFrame.value
const isFuture = (r: LogRow) => r.frame > props.index

/** The scenario action behind an event, for the player-controlled kinds. */
function actionOf(e: TraceEvent): ActionRef | null {
  if (e.kind === 'enter') return { type: 'enter', fish: e.fish }
  if (e.kind === 'place' || e.kind === 'placeInvalid') return { type: 'place', index: e.index }
  if (e.kind === 'remove' || e.kind === 'removeInvalid') return { type: 'remove', index: e.index }
  if (e.kind === 'note') return { type: 'note', index: e.index }
  return null
}

function toggle(key: string) {
  if (open.has(key)) open.delete(key)
  else open.add(key)
}

const editing = ref<string | null>(null)
const editTick = ref('')
const editCell = ref<PlayerCell>('B')
const editText = ref('')

function startEdit(r: LogRow) {
  editing.value = r.key
  editTick.value = formatTime(r.tick)
  if (r.event.kind === 'note') editText.value = r.event.text
  if ('cell' in r.event && CELLS.includes(r.event.cell as PlayerCell))
    editCell.value = r.event.cell as PlayerCell
}

/** True when a note being added or edited would have no text. */
const blank = (text: string) => text.trim() === ''

function saveEdit(r: LogRow) {
  const action = actionOf(r.event)!
  if (action.type === 'note' && blank(editText.value)) return
  const tick = parseTime(editTick.value)
  if (tick === null) return
  const change =
    action.type === 'enter'
      ? { tick }
      : action.type === 'note'
        ? { tick, text: editText.value.trim() }
        : { tick, cell: editCell.value }
  emit('update-action', action, change)
  editing.value = null
}

const addType = ref<NewAction['type']>('place')
const addTick = ref<string>('')
const addCell = ref<PlayerCell>('B')
const addText = ref('')

/** The add bar's tick: the current tick when the time box is empty, `null` when it is not a time. */
const addAt = computed(() => (addTick.value.trim() === '' ? props.tick : parseTime(addTick.value)))

const addBlocked = computed(
  () => addAt.value === null || (addType.value === 'note' && blank(addText.value)),
)

function submitAdd() {
  if (addBlocked.value) return
  const tick = addAt.value!
  const action: NewAction =
    addType.value === 'enter'
      ? { type: 'enter', tick }
      : addType.value === 'note'
        ? { type: 'note', tick, text: addText.value.trim() }
        : { type: addType.value, tick, cell: addCell.value }
  emit('add-action', action)
  addTick.value = ''
  addText.value = ''
}

watch(
  () => props.index,
  async () => {
    await nextTick()
    const el = list.value
    const target = el?.querySelector<HTMLElement>('[data-current="true"]')
    if (!el || !target) return
    el.scrollTo({
      top: target.offsetTop - (el.clientHeight - target.offsetHeight) / 2,
      behavior: 'smooth',
    })
  },
)

/** Text colour of the important events; an arrival at Y is a failure, so it is red and bold. */
const TONE_CLASS: Record<EventTone, string> = {
  enter: 'text-sky-700',
  place: 'text-indigo-700',
  remove: 'text-amber-700',
  arrived: 'font-semibold text-red-600',
}

const rowClass = (r: LogRow) => {
  const tone = eventTone(r.event)
  return [
    'group/row flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-slate-100',
    isCurrent(r) ? 'bg-amber-50' : '',
    isFuture(r) ? 'opacity-40' : '',
    tone ? TONE_CLASS[tone] : '',
  ]
}

const inputClass = 'rounded border border-slate-300 px-1.5 py-0.5 text-xs'
const smallButton = 'rounded px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-200'
</script>

<template>
  <ol
    ref="list"
    class="relative flex h-full flex-col gap-1 overflow-y-auto rounded border border-slate-200 p-2 text-sm"
  >
    <li
      data-tour="add"
      class="sticky top-0 z-10 -mx-2 -mt-2 mb-1 flex items-center gap-1.5 border-b border-slate-200 bg-white px-2 py-1.5 text-xs"
    >
      <span class="text-slate-500">新增</span>
      <select v-model="addType" data-testid="add-type" :class="inputClass">
        <option value="enter">進場</option>
        <option value="place">放兵</option>
        <option value="remove">抽兵</option>
        <option value="note">註解</option>
      </select>
      <input
        v-model="addTick"
        data-testid="add-tick"
        :placeholder="formatTime(tick)"
        title="秒:tick，或直接輸入 tick 數"
        :class="[inputClass, 'w-20 font-mono']"
      />
      <input
        v-if="addType === 'note'"
        v-model="addText"
        data-testid="add-text"
        placeholder="註解內容"
        :class="[inputClass, 'min-w-0 flex-1']"
      />
      <select
        v-else-if="addType !== 'enter'"
        v-model="addCell"
        data-testid="add-cell"
        :class="inputClass"
      >
        <option v-for="c in CELLS" :key="c" :value="c">{{ c }}</option>
      </select>
      <button
        data-testid="add-submit"
        class="rounded bg-slate-800 px-2 py-0.5 text-white disabled:opacity-40"
        :disabled="addBlocked"
        @click="submitAdd"
      >
        新增
      </button>
    </li>

    <template v-for="item in items" :key="item.type === 'row' ? item.row.key : item.key">
      <template v-if="item.type === 'row'">
        <li
          v-if="editing === item.row.key"
          class="flex items-center gap-1.5 rounded bg-slate-50 px-2 py-1 text-xs"
        >
          <span class="text-slate-500">{{ item.row.text }}</span>
          <input
            v-model="editTick"
            data-testid="edit-tick"
            title="秒:tick，或直接輸入 tick 數"
            :class="[inputClass, 'w-20 font-mono']"
          />
          <input
            v-if="actionOf(item.row.event)?.type === 'note'"
            v-model="editText"
            data-testid="edit-text"
            :class="[inputClass, 'min-w-0 flex-1']"
          />
          <select
            v-else-if="actionOf(item.row.event)?.type !== 'enter'"
            v-model="editCell"
            data-testid="edit-cell"
            :class="inputClass"
          >
            <option v-for="c in CELLS" :key="c" :value="c">{{ c }}</option>
          </select>
          <button
            data-testid="edit-save"
            class="rounded bg-slate-800 px-2 py-0.5 text-white disabled:opacity-40"
            :disabled="
              parseTime(editTick) === null ||
              (actionOf(item.row.event)?.type === 'note' && blank(editText))
            "
            @click="saveEdit(item.row)"
          >
            儲存
          </button>
          <button :class="smallButton" @click="editing = null">取消</button>
        </li>
        <li
          v-else
          data-testid="event"
          :data-current="isCurrent(item.row)"
          :data-future="isFuture(item.row)"
          :data-tone="eventTone(item.row.event) ?? undefined"
          :class="rowClass(item.row)"
          @click="emit('select', item.row.frame)"
        >
          <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400">{{
            formatTime(item.row.tick)
          }}</span>
          <span class="flex-1">
            {{ item.row.text }}
            <span
              v-if="'planned' in item.row.event && item.row.event.planned"
              data-testid="planned-tag"
              class="ml-1 rounded bg-violet-100 px-1 text-xs text-violet-700"
              title="自動規劃加上的操作；重新規劃時會被取代"
              >規劃</span
            >
            <span
              v-if="isTrap(frames, item.row.frame, item.row.event)"
              data-testid="trap-tag"
              class="ml-1 rounded bg-emerald-100 px-1 text-xs text-emerald-700"
              title="魚游到的格子上是兵，魚字沒放上，牠會卡在那裡"
              >卡魚</span
            >
          </span>
          <template v-if="actionOf(item.row.event)">
            <button
              data-testid="edit"
              :class="[smallButton, 'invisible group-hover/row:visible']"
              @click.stop="startEdit(item.row)"
            >
              修改
            </button>
            <button
              data-testid="delete"
              :class="[smallButton, 'invisible group-hover/row:visible hover:text-red-700']"
              @click.stop="emit('delete-action', actionOf(item.row.event)!)"
            >
              刪除
            </button>
          </template>
        </li>
      </template>
      <li v-else class="flex flex-col gap-1">
        <button
          data-testid="group"
          :data-current="!open.has(item.key) && item.rows.some(isCurrent)"
          :class="[
            'flex gap-2 rounded px-2 py-1 text-left text-slate-600 hover:bg-slate-100',
            !open.has(item.key) && item.rows.some(isCurrent) ? 'bg-amber-50' : '',
            item.rows.every(isFuture) ? 'opacity-40' : '',
          ]"
          @click="toggle(item.key)"
        >
          <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400">{{
            formatTime(item.rows[0]!.tick)
          }}</span>
          <span>{{ open.has(item.key) ? '▾' : '▸' }} {{ item.rows.length }} 次嘗試游動失敗</span>
        </button>
        <ol
          v-if="open.has(item.key)"
          class="ml-4 flex flex-col gap-1 border-l border-slate-200 pl-2"
        >
          <li
            v-for="r in item.rows"
            :key="r.key"
            data-testid="event"
            :data-current="isCurrent(r)"
            :data-future="isFuture(r)"
            :class="rowClass(r)"
            @click="emit('select', r.frame)"
          >
            <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400">{{
              formatTime(r.tick)
            }}</span>
            <span>{{ r.text }}</span>
          </li>
        </ol>
      </li>
    </template>
  </ol>
</template>
