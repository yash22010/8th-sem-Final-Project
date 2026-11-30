import { mulberry32 } from "./seed"

export interface Student {
  id: number
  name: string
  email: string
  password: string
  enrollmentNumber: string
  department: string
  semester: number
  role: "student"
  avatar: string
  joinDate: string
  status: "active" | "inactive"
}

const FIRST_NAMES = [
  "Aarav","Vivaan","Aditya","Vihaan","Arjun","Sai","Reyansh","Ayaan","Krishna","Ishaan",
  "Shaurya","Atharv","Advik","Pranav","Advaith","Aryan","Dhruv","Kabir","Ritvik","Aarush",
  "Kayaan","Darsh","Veer","Harsh","Divit","Rudra","Neel","Laksh","Rishi","Dev",
  "Ananya","Aanya","Aadhya","Aaradhya","Anvi","Prisha","Myra","Sara","Ira","Anika",
  "Diya","Pari","Kiara","Riya","Saanvi","Kavya","Navya","Ishita","Siya","Tara",
  "Meera","Nisha","Pooja","Sneha","Priya","Shreya","Tanvi","Khushi","Riddhi","Siddhi",
  "Arnav","Rohan","Karan","Nikhil","Rahul","Amit","Vikram","Suresh","Rajesh","Mahesh",
  "Gaurav","Deepak","Manish","Sachin","Ajay","Vijay","Sanjay","Ravi","Ashok","Arun",
  "Neha","Swati","Pallavi","Anjali","Sunita","Rekha","Geeta","Suman","Lata","Shanti",
  "Mohan","Sohan","Gopal","Ramesh","Dinesh","Ganesh","Naresh","Sunil","Anil","Mukesh",
  "Isha","Avni","Zara","Aria","Aisha","Mira","Sia","Pihu","Trisha","Rhea",
  "Sahil","Kunal","Varun","Tarun","Chetan","Milan","Jay","Raj","Om","Krish",
  "Anushka","Shruti","Nandini","Vidya","Jyoti","Kamal","Pankaj","Tushar","Nitin","Saurabh",
  "Akash","Vishal","Rohit","Mohit","Sumit","Vinod","Pramod","Hemant","Rakesh","Bharat",
  "Simran","Gurpreet","Harpreet","Jasmine","Navneet","Manpreet","Kuldeep","Sandeep","Pardeep","Jaspreet",
  "Payal","Komal","Sonali","Deepika","Madhuri","Kajal","Rani","Seema","Sapna","Archana",
  "Yash","Darshan","Mihir","Parth","Chirag","Jatin","Kartik","Sagar","Tejas","Pranav",
  "Aaliya","Fatima","Hina","Rukhsar","Saba","Noor","Amina","Ayesha","Mariam","Zainab",
  "Irfan","Imran","Farhan","Aamir","Salman","Faisal","Asif","Nasir","Tariq","Zaheer",
  "Laxmi","Durga","Saraswati","Parvati","Uma","Radha","Sita","Ganga","Yamuna","Savitri"
]

const LAST_NAMES = [
  "Patel","Sharma","Singh","Kumar","Gupta","Verma","Joshi","Mishra","Agarwal","Mehta",
  "Shah","Reddy","Rao","Nair","Menon","Iyer","Pillai","Das","Bose","Sen",
  "Mukherjee","Banerjee","Chatterjee","Roy","Ghosh","Dutta","Paul","Saha","Malhotra","Kapoor",
  "Khanna","Arora","Bhatia","Sethi","Chadha","Grover","Tiwari","Pandey","Dubey","Shukla",
  "Srivastava","Dwivedi","Tripathi","Saxena","Bhatnagar","Rastogi","Nigam","Kulkarni","Deshpande","Jog",
  "Patil","Desai","Parekh","Modi","Thakkar","Bhatt","Dave","Trivedi","Raval","Panchal",
  "Chauhan","Rathore","Rajput","Solanki","Thakor","Parmar","Gohel","Jadeja","Vaghela","Chavda",
  "Chowdhury","Sarkar","Bhattacharya","Mazumdar","Ganguly","Lahiri","Basu","Nandi","Mitra","Kundu",
  "Yadav","Thakur","Rawat","Bisht","Negi","Jha","Sinha","Prasad","Chandra","Mohan",
  "Thomas","Joseph","George","Mathew","John","Philip","Abraham","Jacob","Kurian","Varghese",
  "Choudhary","Shekhawat","Meena","Saini","Bhandari","Tanwar","Godara","Kumawat","Tak","Soni",
  "Hegde","Shetty","Gowda","Kamath","Bhat","Acharya","Upadhyay","Shastri","Vyas","Purohit",
  "Naidu","Raju","Krishna","Murthy","Swamy","Srinivasan","Venkatesh","Subramaniam","Krishnan","Natarajan",
  "Ali","Khan","Hussain","Syed","Shaikh","Ansari","Qureshi","Mirza","Baig","Rizvi",
  "Khatri","Lohia","Poddar","Goenka","Bajaj","Birla","Dalmia","Singhania","Ruia","Ambani"
]

const DEPARTMENTS = [
  "Computer Science",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Information Technology",
  "Electronics & Communication",
  "Chemical Engineering",
  "Mathematics",
  "Physics",
  "Biotechnology",
]

const TOTAL_STUDENTS = 20000

export function getStudent(id: number): Student {
  if (id < 1 || id > TOTAL_STUDENTS) {
    throw new Error(`Student ID must be between 1 and ${TOTAL_STUDENTS}`)
  }

  const rng = mulberry32(id * 7919) // Use prime multiplier for better distribution
  const firstName = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)]
  const lastName = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]
  const department = DEPARTMENTS[Math.floor(rng() * DEPARTMENTS.length)]
  const semester = Math.floor(rng() * 8) + 1
  const isActive = rng() > 0.05 // 95% active

  // Generate join date spread over 4 years
  const yearOffset = Math.floor(rng() * 4)
  const monthOffset = Math.floor(rng() * 12)
  const dayOffset = Math.floor(rng() * 28) + 1
  const joinDate = new Date(2022 + yearOffset, monthOffset, dayOffset)

  return {
    id,
    name: `${firstName} ${lastName}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${id}@student.examportal.com`,
    password: `student${id}@exam`,
    enrollmentNumber: `ENR-${2022 + yearOffset}-${String(id).padStart(5, "0")}`,
    department,
    semester,
    role: "student",
    avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${firstName[0]}${lastName[0]}&backgroundColor=${getAvatarColor(id)}`,
    joinDate: joinDate.toISOString().split("T")[0],
    status: isActive ? "active" : "inactive",
  }
}

function getAvatarColor(id: number): string {
  const colors = ["0369a1", "0e7490", "0d9488", "059669", "ca8a04", "dc2626", "9333ea", "c026d3"]
  return colors[id % colors.length]
}

export function getStudents(
  page: number,
  pageSize: number,
  search?: string,
  department?: string
): { students: Student[]; total: number } {
  // For search/filter, we need to scan through students
  if (search || department) {
    const filtered: Student[] = []
    const searchLower = search?.toLowerCase() || ""

    for (let i = 1; i <= TOTAL_STUDENTS; i++) {
      const student = getStudent(i)
      if (department && student.department !== department) continue
      if (
        searchLower &&
        !student.name.toLowerCase().includes(searchLower) &&
        !student.email.toLowerCase().includes(searchLower) &&
        !student.enrollmentNumber.toLowerCase().includes(searchLower)
      )
        continue
      filtered.push(student)
    }

    const start = (page - 1) * pageSize
    return {
      students: filtered.slice(start, start + pageSize),
      total: filtered.length,
    }
  }

  // Direct pagination without filtering
  const start = (page - 1) * pageSize + 1
  const end = Math.min(start + pageSize - 1, TOTAL_STUDENTS)
  const students: Student[] = []

  for (let i = start; i <= end; i++) {
    students.push(getStudent(i))
  }

  return { students, total: TOTAL_STUDENTS }
}

export function getTotalStudents(): number {
  return TOTAL_STUDENTS
}

export function getDepartments(): string[] {
  return [...DEPARTMENTS]
}

export function authenticateStudent(email: string, password: string): Student | null {
  // Extract ID from email pattern or try all students within reasonable range
  // Password pattern is student{id}@exam
  const passwordMatch = password.match(/^student(\d+)@exam$/)
  if (passwordMatch) {
    const id = parseInt(passwordMatch[1])
    if (id >= 1 && id <= TOTAL_STUDENTS) {
      const student = getStudent(id)
      if (student.email.toLowerCase() === email.toLowerCase()) {
        return student
      }
    }
  }

  // Fallback: search first 100 students for demo purposes
  for (let i = 1; i <= 100; i++) {
    const student = getStudent(i)
    if (student.email.toLowerCase() === email.toLowerCase() && student.password === password) {
      return student
    }
  }

  return null
}

export function getStudentsByDepartment(): Record<string, number> {
  const counts: Record<string, number> = {}
  DEPARTMENTS.forEach((d) => (counts[d] = 0))

  // Sample every 10th student for performance
  for (let i = 1; i <= TOTAL_STUDENTS; i += 10) {
    const student = getStudent(i)
    counts[student.department] = (counts[student.department] || 0) + 10
  }

  return counts
}
