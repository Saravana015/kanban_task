import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Task {
  id: number;
  title: string;
  date: string;
  priority: string;
  status: 'todo' | 'progress' | 'done';
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  tasks: Task[] = [
    { id: 1, title: 'read 2 pages in a book', date: '2026-02-13', priority: 'Easy', status: 'todo' },
    { id: 2, title: 'coding', date: '2026-02-13', priority: 'High', status: 'progress' },
    { id: 3, title: 'run', date: '2026-02-12', priority: 'Easy', status: 'done' },
    { id: 4, title: 'gym', date: '2026-02-13', priority: 'Medium', status: 'done' }
  ];

  newTitle = '';
  newDate = '';
  newPriority = 'Medium';

  draggedTask!: Task;

  addTask() {
    if (!this.newTitle || !this.newDate) return;

    this.tasks.push({
      id: Date.now(),
      title: this.newTitle,
      date: this.newDate,
      priority: this.newPriority,
      status: 'todo'
    });

    this.newTitle = '';
    this.newDate = '';
    this.newPriority = 'Medium';
  }

  startDrag(task: Task) {
    this.draggedTask = task;
  }

  drop(status: Task['status']) {
    if (this.draggedTask) {
      this.draggedTask.status = status;
    }
  }

  editTask(task: Task) {
    const title = prompt('Edit task', task.title);
    if (title) task.title = title;
  }

  getTasks(status: Task['status']) {
    return this.tasks.filter(t => t.status === status);
  }
}
