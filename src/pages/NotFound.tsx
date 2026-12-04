import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { EmptyState } from '../components/ui'

export default function NotFound() {
  return <EmptyState icon={<Compass className="h-7 w-7" />} title="העמוד לא נמצא" text="הקישור שגוי או שהעמוד הוסר." action={<Link to="/" className="btn-primary mt-2">לדף הבית</Link>} />
}
