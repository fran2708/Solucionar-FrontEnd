import type { Service } from "../services/services";

type ServiceList = Service[];

export interface ServiceFilterStrategy {
  apply(services: ServiceList): ServiceList;
}

export class NoopFilterStrategy implements ServiceFilterStrategy {
  apply(services: ServiceList): ServiceList {
    return services;
  }
}

export class AvailabilityFilterStrategy implements ServiceFilterStrategy {
  private onlyAvailable: boolean;

  constructor(onlyAvailable: boolean) {
    this.onlyAvailable = onlyAvailable;
  }

  apply(services: ServiceList): ServiceList {
    if (!this.onlyAvailable) return services;
    return services.filter((service) => service.active);
  }
}

export class PriceRangeFilterStrategy implements ServiceFilterStrategy {
  private min?: number;
  private max?: number;

  constructor(min?: number, max?: number) {
    this.min = min;
    this.max = max;
  }

  apply(services: ServiceList): ServiceList {
    if (typeof this.min !== "number" && typeof this.max !== "number") {
      return services;
    }
    return services.filter((service) => {
      const effectivePrice = service.price_to_agree ? 0 : service.price;
      if (typeof this.min === "number" && effectivePrice < this.min) return false;
      if (typeof this.max === "number" && effectivePrice > this.max) return false;
      return true;
    });
  }
}

export class CompositeFilterStrategy implements ServiceFilterStrategy {
  private strategies: ServiceFilterStrategy[];

  constructor(strategies: ServiceFilterStrategy[]) {
    this.strategies = strategies;
  }

  apply(services: ServiceList): ServiceList {
    return this.strategies.reduce((acc, strategy) => strategy.apply(acc), services);
  }
}
