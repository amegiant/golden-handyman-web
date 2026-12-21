import { expect, it } from "vitest";
import { business } from "../config/business";
import { getPage, paths } from "./pages";
import { pageGraph } from "./schema";

const local = paths.map(path => getPage(path)!).filter(page => page.kind === "city" || page.kind === "city-service");

it.each(local)("uses the existing Denver provider for the service area on $path", page => {
  const graph = pageGraph(page)["@graph"];
  const services = graph.filter(node => node["@type"] === "Service");
  expect(services).toHaveLength(1);
  const service = services[0]!;
  expect(service).toMatchObject({
    description: page.description,
    areaServed: { name: page.city + ", CO" },
    url: page.canonical,
  });
  const id = (service.provider as Record<string, unknown>)["@id"];
  const company = graph.filter(node => [node["@type"]].flat().includes("HomeAndConstructionBusiness"));
  expect(company).toHaveLength(1);
  expect(company[0]).toMatchObject({
    "@id": id, address: { addressLocality: business.address.city, streetAddress: business.address.street },
  });
  expect(service.address).toBeUndefined();
  expect(service.offers).toBeUndefined();
});
