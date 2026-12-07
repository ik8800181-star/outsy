import type { Activity } from './types'

const future = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export const starterActivities: Activity[] = [
  { id:'a1', title:'Saturday cricket — friendly game', sport:'Cricket', city:'Peshawar', venue:'Hayatabad Sports Complex', date:future(1), time:'16:30', skill:'Casual', spots:3, capacity:14, host:'Hamza R.', hostInitials:'HR', description:'A relaxed evening game. Bring your energy; we have a few extra bats.', joined:false, mine:false, status:'Open' },
  { id:'a2', title:'5-a-side football', sport:'Football', city:'Islamabad', venue:'F-9 Park, football ground', date:future(2), time:'18:00', skill:'Intermediate', spots:2, capacity:10, host:'Ayesha K.', hostInitials:'AK', description:'Looking for two more players. Friendly, competitive and respectful.', joined:false, mine:false, status:'Open' },
  { id:'a3', title:'Badminton doubles session', sport:'Badminton', city:'Lahore', venue:'Model Town Sports Club', date:future(3), time:'10:00', skill:'All levels', spots:1, capacity:4, host:'Usman A.', hostInitials:'UA', description:'Book in for a fun doubles session. Rackets available to share.', joined:false, mine:false, status:'Open' },
  { id:'a4', title:'Easy morning cycling loop', sport:'Cycling', city:'Karachi', venue:'Clifton Sea View', date:future(4), time:'07:00', skill:'Beginner', spots:5, capacity:8, host:'Maha S.', hostInitials:'MS', description:'An easy pace, coffee stop after. Helmets are required.', joined:false, mine:false, status:'Open' },
  { id:'a5', title:'Basketball pickup game', sport:'Basketball', city:'Dubai', venue:'JLT Community Park', date:future(2), time:'19:00', skill:'Casual', spots:4, capacity:10, host:'Omar N.', hostInitials:'ON', description:'Open run, rotating teams. Please arrive 10 minutes early.', joined:false, mine:false, status:'Open' },
  { id:'a6', title:'Weekend park run', sport:'Running', city:'London', venue:'Hyde Park, Serpentine Gate', date:future(5), time:'08:30', skill:'All levels', spots:7, capacity:15, host:'Daniel W.', hostInitials:'DW', description:'A social 5K at a comfortable pace. No one gets left behind.', joined:false, mine:false, status:'Open' }
]
