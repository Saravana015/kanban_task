import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class KanbanService {

  private apiUrl = 'http://localhost:3000/columns';

  constructor(private http: HttpClient) {}

  getColumns() {
    return this.http.get<any[]>(this.apiUrl);
  }

  updateColumn(column: any) {
    return this.http.put(`${this.apiUrl}/${column.id}`, column);
  }

  addColumn(column: any) {
    return this.http.post(this.apiUrl, column);
  }

  deleteColumn(id: string) {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}