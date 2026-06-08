import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzTypographyModule } from 'ng-zorro-antd/typography';
import { Area, AREAS, Person } from '../../models/person.model';
import { PeopleService } from '../../services/people.service';

const AREA_COLORS: Record<Area, string> = {
  Tecnología: 'blue',
  Producto: 'purple',
  Personas: 'green',
  Comercial: 'orange',
  Finanzas: 'cyan',
};

@Component({
  selector: 'app-directory',
  imports: [
    DatePipe,
    FormsModule,
    NzAvatarModule,
    NzButtonModule,
    NzDrawerModule,
    NzSelectModule,
    NzTableModule,
    NzTagModule,
    NzTypographyModule,
  ],
  templateUrl: './directory.html',
  styleUrl: './directory.scss',
})
export class Directory {
  private peopleService = inject(PeopleService);
  private allPeople = this.peopleService.getAll();

  protected selectedArea = signal<Area | null>(null);
  protected filteredPeople = computed(() => {
    const a = this.selectedArea();
    return a === null ? this.allPeople : this.allPeople.filter((p) => p.area === a);
  });

  protected readonly areas = AREAS;

  protected selectedPerson = signal<Person | null>(null);
  protected drawerVisible = signal<boolean>(false);

  protected areaColor(area: Area): string {
    return AREA_COLORS[area] ?? 'default';
  }

  protected selectPerson(p: Person): void {
    this.selectedPerson.set(p);
    this.drawerVisible.set(true);
  }

  protected closePanel(): void {
    this.drawerVisible.set(false);
  }

  protected afterClose(): void {
    this.selectedPerson.set(null);
  }

  protected initials(name: string): string {
    return name
      .split(' ')
      .filter((w) => w.length > 0)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
}
