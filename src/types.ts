export type Sport = 'Cricket' | 'Football' | 'Basketball' | 'Badminton' | 'Running' | 'Cycling' | 'Tennis' | 'Other'
export type Activity = {
  id: string
  title: string
  sport: Sport
  city: string
  venue: string
  date: string
  time: string
  skill: 'Beginner' | 'Casual' | 'Intermediate' | 'Advanced' | 'All levels'
  spots: number
  capacity: number
  host: string
  hostInitials: string
  description: string
  joined: boolean
  mine: boolean
  status: 'Open' | 'Full'
}
