import { useParams } from 'react-router-dom';
import { PracticeLayout } from '../components/practice/PracticeLayout';

export default function QuestionPage() {
  const { id } = useParams<{ id: string }>();
  return id ? <PracticeLayout questionId={id} /> : <div className="p-8">No question ID</div>;
}
