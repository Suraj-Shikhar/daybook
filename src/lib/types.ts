export type Task = {
  id: string
  title: string
  done: boolean
  due_date: string
  created_at: string
}

export type Idea = {
  id: string
  text: string
  created_at: string
}

export type Reel = {
  id: string
  url: string
  note: string
  created_at: string
}

export type Skill = {
  id: string
  name: string
  target_hours: number
  period: 'week' | 'month'
  /** HH:MM to nudge if no session was logged that day, or null for no reminder. */
  remind_at: string | null
  timezone: string
  created_at: string
}

export type SkillLog = {
  id: string
  skill_id: string
  hours: number
  logged_on: string
  note: string
  created_at: string
}

export type SkillItem = {
  id: string
  skill_id: string
  text: string
  url: string
  done: boolean
  created_at: string
}
